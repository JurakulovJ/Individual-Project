"""
Tests for the SerpApi Google Hotels provider and the hotel search fallback.
All HTTP calls are mocked with httpx.MockTransport: no API key or network is needed.
"""

from datetime import date

import httpx
import pytest

from app.core.config import settings
from app.providers import booking_provider as booking_module
from app.providers.serpapi_provider import SerpApiError, SerpApiHotelsProvider, resolve_stay_dates

SAMPLE_PROPERTY = {
    "type": "hotel",
    "name": "Hilton Istanbul Bosphorus",
    "property_token": "ChcIabc123",
    "description": "Cumhuriyet Cd. No:50, Harbiye",
    "gps_coordinates": {"latitude": 41.0425, "longitude": 28.9877},
    "check_in_time": "3:00 PM",
    "check_out_time": "12:00 PM",
    "total_rate": {"extracted_lowest": 1400},
    "rate_per_night": {"extracted_lowest": 200},
    "prices": [
        {"source": "Booking.com", "rate_per_night": {"extracted_lowest": 210}, "free_cancellation": True},
        {"source": "Agoda", "rate_per_night": {"extracted_lowest": 195}},
    ],
    "images": [
        {"thumbnail": "https://lh5.googleusercontent.com/t1", "original_image": "https://example.com/real1.jpg"},
        {"thumbnail": "https://lh5.googleusercontent.com/t2=s10000"},
    ],
    "overall_rating": 4.6,
    "reviews": 8123,
    "extracted_hotel_class": 5,
    "amenities": ["Free Wi-Fi", "Breakfast ($)", "Pool"],
    "nearby_places": [{"name": "Osmanbey", "transportations": [{"type": "Walking", "duration": "6 min"}]}],
}


def _provider(handler) -> SerpApiHotelsProvider:
    return SerpApiHotelsProvider(http_client=httpx.AsyncClient(transport=httpx.MockTransport(handler)))


@pytest.fixture(autouse=True)
def _serpapi_key(monkeypatch):
    monkeypatch.setattr(settings, "SERPAPI_API_KEY", "test-key")


@pytest.mark.asyncio
async def test_maps_real_hotel_fields():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.params["engine"] == "google_hotels"
        assert request.url.params["check_in_date"] == "2099-11-12"
        return httpx.Response(200, json={"properties": [SAMPLE_PROPERTY]})

    hotels = await _provider(handler).search_hotels("Istanbul", "2099-11-12", "2099-11-19", adults=2)

    assert len(hotels) == 1
    h = hotels[0]
    assert h.id == "serp-ChcIabc123"
    assert h.name == "Hilton Istanbul Bosphorus"
    # Google-hosted photos are requested at 1200px instead of full size
    assert h.images == ["https://example.com/real1.jpg", "https://lh5.googleusercontent.com/t2=w1200"]
    assert h.stars == 5
    assert h.rating == 9.2  # Google's 4.6 / 5 on the app's 10-point scale
    assert h.total_price == 1400
    assert h.old_price == h.total_price  # no invented discount
    assert h.meal_plan == "BB"
    assert h.free_cancellation is True
    # Real partner prices, cheapest first, totalled over 7 nights
    assert [(o.provider, o.price) for o in h.provider_offers] == [("Agoda", 1365), ("Booking.com", 1470)]
    assert h.provider_offers[0].is_cheapest
    assert h.nearby_places[0] == {"name": "Osmanbey", "distance": "Walking, 6 min"}


@pytest.mark.asyncio
async def test_skips_properties_without_price_or_location():
    no_price = {**SAMPLE_PROPERTY, "property_token": "p2", "total_rate": None, "rate_per_night": None}
    no_gps = {**SAMPLE_PROPERTY, "property_token": "p3", "gps_coordinates": {}}
    rental = {**SAMPLE_PROPERTY, "property_token": "p4", "type": "vacation rental"}

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"properties": [SAMPLE_PROPERTY, no_price, no_gps, rental]})

    hotels = await _provider(handler).search_hotels("Istanbul")
    assert [h.id for h in hotels] == ["serp-ChcIabc123"]


@pytest.mark.asyncio
async def test_results_are_cached_to_save_credits():
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(200, json={"properties": [SAMPLE_PROPERTY]})

    provider = _provider(handler)
    await provider.search_hotels("Istanbul", "2099-11-12", "2099-11-19")
    await provider.search_hotels("istanbul", "2099-11-12", "2099-11-19")
    assert calls == 1


@pytest.mark.asyncio
async def test_api_error_raises():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"error": "Your account has run out of searches."})

    with pytest.raises(SerpApiError, match="run out of searches"):
        await _provider(handler).search_hotels("Istanbul")


@pytest.mark.asyncio
async def test_hotel_search_uses_real_hotels_when_available(monkeypatch):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"properties": [SAMPLE_PROPERTY]})

    monkeypatch.setattr(booking_module, "serpapi_provider", _provider(handler))
    result = await booking_module.BookingHotelProvider().search_hotels(destination="Стамбул")

    assert result.source == "serpapi_live"
    assert [h.name for h in result.items] == ["Hilton Istanbul Bosphorus"]  # no generated hotels mixed in
    assert result.errors == []


@pytest.mark.asyncio
async def test_hotel_search_falls_back_to_demo_catalog_on_error(monkeypatch):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(401, json={"error": "Invalid API key."})

    monkeypatch.setattr(booking_module, "serpapi_provider", _provider(handler))
    result = await booking_module.BookingHotelProvider().search_hotels(destination="Стамбул")

    assert result.source == "mock"
    assert len(result.items) > 50
    assert result.errors == [{"provider": "serpapi", "message": "Invalid API key."}]


@pytest.mark.asyncio
async def test_hotel_search_without_key_uses_demo_catalog(monkeypatch):
    monkeypatch.setattr(settings, "SERPAPI_API_KEY", "")
    result = await booking_module.BookingHotelProvider().search_hotels(destination="Стамбул")
    assert result.source == "mock"
    assert result.errors == []


@pytest.mark.asyncio
async def test_without_site_prices_offers_google_lowest_price():
    no_prices = {**SAMPLE_PROPERTY, "prices": []}

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"properties": [no_prices]})

    [hotel] = await _provider(handler).search_hotels("Istanbul", "2099-11-12", "2099-11-19")
    assert [(o.provider, o.price, o.is_cheapest) for o in hotel.provider_offers] == [("Google Hotels", 1400, True)]
    assert hotel.cheapest_provider == "Google Hotels"


def test_stay_dates_are_never_in_the_past():
    today = date(2026, 12, 17)
    # Valid future dates are kept
    assert resolve_stay_dates("2027-01-10", "2027-01-13", today) == ("2027-01-10", "2027-01-13")
    # Past dates move two weeks ahead, keeping the 7-night stay
    assert resolve_stay_dates("2026-11-12", "2026-11-19", today) == ("2026-12-31", "2027-01-07")
    # Missing dates: two weeks ahead, 7 nights
    assert resolve_stay_dates(None, None, today) == ("2026-12-31", "2027-01-07")
    # Check-out before check-in: 7 nights
    assert resolve_stay_dates("2027-02-10", "2027-02-01", today) == ("2027-02-10", "2027-02-17")
