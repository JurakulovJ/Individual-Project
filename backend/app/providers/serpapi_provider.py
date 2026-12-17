"""
SerpApi Google Hotels provider: real hotels with real photos, ratings and partner prices.

Docs: https://serpapi.com/google-hotels-api
Activated automatically when SERPAPI_API_KEY is set in .env. Every uncached search costs one
SerpApi credit, so results are cached in memory for SERPAPI_CACHE_TTL_SECONDS.
"""

import logging
import math
import re
from datetime import date, datetime, timedelta
from typing import Any
from urllib.parse import quote_plus

import httpx

from app.core.config import settings
from app.providers.base import TTLCache
from app.schemas.booking import HotelCoordinates, HotelItem, HotelProviderOffer
from app.services.deeplinks import (
    build_agoda_google_hotels_link,
    build_booking_com_hotel_link,
    build_hotels_com_link,
    build_trip_com_hotel_link,
    normalize_to_iso_date,
)

logger = logging.getLogger(__name__)

BASE_URL = "https://serpapi.com/search.json"
REQUEST_TIMEOUT_SECONDS = 15.0
CURRENCY = "USD"  # the rest of the app shows prices in USD


class SerpApiError(Exception):
    """Raised when SerpApi returns an error (bad key, quota exhausted, network failure...)."""


def _nights_between(check_in: str, check_out: str) -> int:
    try:
        diff = (datetime.strptime(check_out, "%Y-%m-%d") - datetime.strptime(check_in, "%Y-%m-%d")).days
        return max(1, min(30, diff))
    except ValueError:
        return 1


def resolve_stay_dates(check_in: str | None, check_out: str | None, today: date | None = None) -> tuple[str, str]:
    """
    ISO check-in/check-out dates that Google Hotels accepts: never in the past, check-out after
    check-in. Missing or past dates move to two weeks from today, keeping the length of the stay.
    """
    today = today or date.today()
    try:
        ci = date.fromisoformat(normalize_to_iso_date(check_in, "")) if check_in else None
    except ValueError:
        ci = None
    try:
        co = date.fromisoformat(normalize_to_iso_date(check_out, "")) if check_out else None
    except ValueError:
        co = None

    nights = (co - ci).days if ci and co and co > ci else 7
    nights = max(1, min(30, nights))
    if ci is None or ci < today:
        ci = today + timedelta(days=14)
    return ci.isoformat(), (ci + timedelta(days=nights)).isoformat()


def _parse_stars(prop: dict[str, Any]) -> int:
    raw = prop.get("extracted_hotel_class")
    if raw is None:
        match = re.search(r"\d", str(prop.get("hotel_class") or ""))
        raw = match.group(0) if match else 0
    try:
        return max(0, min(5, int(raw)))
    except (TypeError, ValueError):
        return 0


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def _offer_link(source: str, hotel_name: str, city: str, ci: str, co: str, adults: int, fallback: str) -> str:
    """Deep link for a booking site named in Google Hotels' price list."""
    s = source.lower()
    if "booking.com" in s:
        return build_booking_com_hotel_link(hotel_name, city, ci, co, adults)
    if "hotels.com" in s:
        return build_hotels_com_link(hotel_name, city, ci, co, adults)
    if "trip.com" in s:
        return build_trip_com_hotel_link(hotel_name, city, ci, co, adults)
    if "agoda" in s:
        return build_agoda_google_hotels_link(hotel_name, city, ci, co)
    return fallback


def _sized_image(url: str) -> str:
    """Google-hosted photos come at full size (=s10000); 1200px is plenty and loads much faster."""
    if "googleusercontent.com" in url:
        return re.sub(r"=[swh]\d+(-[a-z0-9-]+)?$", "=w1200", url)
    return url


def _slug(source: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", source.lower()).strip("-") or "partner"


def parse_property(
    prop: dict[str, Any],
    city: str,
    ci: str,
    co: str,
    adults: int,
    center: tuple[float, float] | None,
) -> HotelItem | None:
    """Map one Google Hotels property to our HotelItem. Returns None if it has no price or location."""
    name = (prop.get("name") or "").strip()
    token = prop.get("property_token")
    gps = prop.get("gps_coordinates") or {}
    lat, lng = gps.get("latitude"), gps.get("longitude")
    if not name or not token or lat is None or lng is None:
        return None
    # This is a hotel catalogue: skip holiday rentals ("vacation rental") and other property types
    if prop.get("type") and prop["type"] != "hotel":
        return None

    nights = _nights_between(ci, co)
    total_rate = (prop.get("total_rate") or {}).get("extracted_lowest")
    nightly_rate = (prop.get("rate_per_night") or {}).get("extracted_lowest")
    if total_rate:
        total_price = float(total_rate)
    elif nightly_rate:
        total_price = float(nightly_rate) * nights
    else:
        return None  # hotels without a price can't be compared or sorted
    total_price = round(total_price, 0)

    images = [
        _sized_image(im.get("original_image") or im.get("thumbnail"))
        for im in prop.get("images") or []
        if im.get("original_image") or im.get("thumbnail")
    ]

    # Google rates hotels from 1 to 5; the app uses a 10-point scale
    raw_rating = prop.get("overall_rating")
    rating = round(float(raw_rating) * 2, 1) if raw_rating else 0.0
    reviews = int(prop.get("reviews") or 0)

    amenities = [str(a) for a in prop.get("amenities") or []]
    breakfast = any("breakfast" in a.lower() or "завтрак" in a.lower() for a in amenities)

    google_link = (
        prop.get("link") or f"https://www.google.com/travel/hotels?q={quote_plus(f'{name} {city}')}&dates={ci}_{co}"
    )
    offers: list[HotelProviderOffer] = []
    free_cancellation = False
    for price in prop.get("prices") or []:
        source = (price.get("source") or "").strip()
        per_night = (price.get("rate_per_night") or {}).get("extracted_lowest")
        if not source or not per_night:
            continue
        cancel = bool(price.get("free_cancellation"))
        free_cancellation = free_cancellation or cancel
        offers.append(
            HotelProviderOffer(
                provider=source,
                provider_slug=_slug(source),
                price=round(float(per_night) * nights, 0),
                currency=CURRENCY,
                meal_label="Завтрак вкл." if breakfast else "Без питания",
                cancellation_label="Бесплатная отмена" if cancel else "Условия на сайте партнёра",
                deep_link=_offer_link(source, name, city, ci, co, adults, google_link),
            )
        )
    if not offers:
        # The search list often has no per-site prices; link Google's real lowest price instead
        offers.append(
            HotelProviderOffer(
                provider="Google Hotels",
                provider_slug="google-hotels",
                price=total_price,
                currency=CURRENCY,
                meal_label="Завтрак вкл." if breakfast else "Без питания",
                cancellation_label="Условия на сайте партнёра",
                deep_link=google_link,
            )
        )
    offers.sort(key=lambda o: o.price)
    offers[0].is_cheapest = True

    nearby = []
    for place in prop.get("nearby_places") or []:
        transports = place.get("transportations") or []
        how = f"{transports[0].get('type', '')}, {transports[0].get('duration', '')}".strip(", ") if transports else ""
        nearby.append({"name": str(place.get("name") or ""), "distance": how})

    if center:
        dist_km = round(_haversine_km(center[0], center[1], float(lat), float(lng)), 1)
    else:
        dist_km = 0.0

    return HotelItem(
        id=f"serp-{token}",
        name=name,
        city=city,
        city_en=city,
        stars=_parse_stars(prop),
        eco_certified=bool(prop.get("eco_certified")),
        rating=rating,
        rating_label=f"{rating:.1f}".replace(".", ",") if rating else "—",
        reviews_count=reviews,
        ta_circles=round((float(raw_rating) if raw_rating else 0.0) * 2) / 2,
        address=(prop.get("description") or city).strip(),
        distance_to_center_km=dist_km,
        distance_center_label=f"{str(dist_km).replace('.', ',')} км от центра" if center else "",
        nearest_metro=f"{nearby[0]['name']} ({nearby[0]['distance']})" if nearby and nearby[0]["distance"] else "",
        coordinates=HotelCoordinates(lat=float(lat), lng=float(lng)),
        images=images,
        slides_total=len(images),
        loyalty_points=max(1, int(total_price * 0.03)),
        room_type="Стандартный номер",
        meal_plan="BB" if breakfast else "RO",
        meal_label="Завтрак вкл." if breakfast else "Без питания",
        meal_included=breakfast,
        free_cancellation=free_cancellation,
        cancellation_label="Беспл. отмена" if free_cancellation else "Условия у партнёра",
        payment_type="Оплата на сайте партнёра",
        old_price=total_price,  # no invented "discounts" on real data
        total_price=total_price,
        nights=nights,
        guests=max(1, adults),
        currency=CURRENCY,
        map_price_label=f"{int(total_price)} $",
        description=(prop.get("description") or "").strip(),
        amenities=amenities,
        nearby_places=nearby,
        check_in_time=prop.get("check_in_time") or "14:00",
        check_out_time=prop.get("check_out_time") or "12:00",
        cheapest_provider=offers[0].provider if offers else "Google Hotels",
        provider_offers=offers,
    )


class SerpApiHotelsProvider:
    def __init__(self, http_client: httpx.AsyncClient | None = None) -> None:
        self._cache = TTLCache(default_ttl_seconds=settings.SERPAPI_CACHE_TTL_SECONDS)
        self._http = http_client

    def is_enabled(self) -> bool:
        return settings.has_valid_serpapi_key

    async def _get(self, params: dict[str, str]) -> dict[str, Any]:
        try:
            if self._http is not None:
                resp = await self._http.get(BASE_URL, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
            else:
                async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS) as client:
                    resp = await client.get(BASE_URL, params=params)
        except httpx.HTTPError as exc:
            raise SerpApiError(f"Network error: {exc.__class__.__name__}") from exc

        try:
            payload = resp.json()
        except ValueError as exc:
            raise SerpApiError(f"Invalid response (HTTP {resp.status_code})") from exc

        # SerpApi reports problems (invalid key, no credits left...) in an "error" field
        if resp.status_code != 200 or payload.get("error"):
            raise SerpApiError(str(payload.get("error") or f"HTTP {resp.status_code}"))
        return payload

    async def search_hotels(
        self,
        city: str,
        check_in: str | None = None,
        check_out: str | None = None,
        adults: int = 2,
        center: tuple[float, float] | None = None,
    ) -> list[HotelItem]:
        """Real hotels in a city. Raises SerpApiError on failure, returns [] if Google found nothing."""
        ci, co = resolve_stay_dates(check_in, check_out)
        adults = max(1, adults)
        cache_key = f"hotels:{city.lower()}:{ci}:{co}:{adults}"
        cached = self._cache.get(cache_key)
        if cached is not None:
            return cached

        payload = await self._get(
            {
                "engine": "google_hotels",
                "q": f"hotels in {city}",
                "check_in_date": ci,
                "check_out_date": co,
                "adults": str(adults),
                "currency": CURRENCY,
                "hl": "ru",
                "api_key": settings.SERPAPI_API_KEY.strip(),
            }
        )
        props = payload.get("properties") or []
        if center is None:
            coords = [
                (p["gps_coordinates"]["latitude"], p["gps_coordinates"]["longitude"])
                for p in props
                if (p.get("gps_coordinates") or {}).get("latitude") is not None
            ]
            if coords:
                center = (sum(c[0] for c in coords) / len(coords), sum(c[1] for c in coords) / len(coords))

        hotels = [h for p in props if (h := parse_property(p, city, ci, co, adults, center)) is not None]
        logger.info("SerpApi returned %d hotels for %s (%d usable)", len(props), city, len(hotels))
        self._cache.set(cache_key, hotels)
        return hotels


serpapi_provider = SerpApiHotelsProvider()
