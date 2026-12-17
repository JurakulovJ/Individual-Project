import logging
from datetime import datetime

import httpx

from app.adapters.mock_provider import mock_provider
from app.core.config import settings
from app.providers.base import BaseHotelProvider, TTLCache
from app.providers.serpapi_provider import SerpApiError, serpapi_provider
from app.schemas.booking import (
    HotelCoordinates,
    HotelFilterFacets,
    HotelItem,
    HotelLocationSuggestion,
    HotelSearchResponse,
)
from app.services.catalog_engine import CITY_PROFILES, generate_city_hotels, resolve_city_profile
from app.services.deeplinks import normalize_to_iso_date

logger = logging.getLogger(__name__)


class BookingHotelProvider(BaseHotelProvider):
    """
    Direct Multi-Provider Hotel Search & Comparison Engine:
    1. Real hotels, photos and partner prices from SerpApi Google Hotels when SERPAPI_API_KEY is set.
    2. Otherwise falls back to the generated demo catalog (`catalog_engine.py`, source="mock"),
       whose hotels and photos are illustrative only.
    """

    def __init__(self) -> None:
        self._cache = TTLCache(default_ttl_seconds=300)

    def _headers(self) -> dict[str, str]:
        return {
            "X-RapidAPI-Key": settings.RAPIDAPI_KEY.strip(),
            "X-RapidAPI-Host": settings.RAPIDAPI_BOOKING_HOST.strip(),
        }

    def _compute_nights(self, check_in: str | None, check_out: str | None) -> int:
        try:
            ci = datetime.strptime(normalize_to_iso_date(check_in, "2026-11-12"), "%Y-%m-%d")
            co = datetime.strptime(normalize_to_iso_date(check_out, "2026-11-19"), "%Y-%m-%d")
            diff = (co - ci).days
            return max(1, min(30, diff)) if diff > 0 else 7
        except Exception:
            return 7

    async def search_locations(self, query: str, locale: str = "ru") -> list[HotelLocationSuggestion]:
        q = (query or "").strip() or "Стамбул"
        cache_key = f"booking_loc:{locale}:{q.lower()}"
        cached = self._cache.get(cache_key)
        if cached is not None:
            return cached

        # 1. RapidAPI Booking.com searchDestination if configured
        if settings.has_valid_booking_key:
            url = f"https://{settings.RAPIDAPI_BOOKING_HOST.strip()}/api/v1/hotels/searchDestination"
            try:
                async with httpx.AsyncClient(timeout=5.0) as client:
                    resp = await client.get(
                        url,
                        params={"query": q, "languagecode": locale},
                        headers=self._headers(),
                    )
                    if resp.status_code == 200:
                        payload = resp.json()
                        data_list = payload.get("data", []) if isinstance(payload, dict) else payload
                        if isinstance(data_list, list) and len(data_list) > 0:
                            results: list[HotelLocationSuggestion] = []
                            for item in data_list[:8]:
                                name = item.get("name") or q
                                country = item.get("country") or ""
                                results.append(
                                    HotelLocationSuggestion(
                                        dest_id=str(item.get("dest_id") or "20088325"),
                                        dest_type=str(item.get("dest_type") or "city").lower(),
                                        name=name,
                                        city_name=item.get("city_name") or name,
                                        country=country,
                                        label=item.get("label") or f"{name}, {country}",
                                        hotels_count=int(item.get("nr_hotels") or 98),
                                        code=name[:3].upper(),
                                        source="booking_live",
                                    )
                                )
                            self._cache.set(cache_key, results)
                            return results
            except Exception:
                pass

        # 2. Local fast match from CITY_PROFILES + MockProvider destinations
        q_low = q.lower()
        local_matches: list[HotelLocationSuggestion] = []
        for idx, (key, prof) in enumerate(CITY_PROFILES.items()):
            if (
                q_low in prof["city_ru"].lower()
                or q_low in prof["city_en"].lower()
                or q_low in prof["country_ru"].lower()
                or any(q_low in al for al in prof["aliases"])
            ):
                full_lbl = f"{prof['city_ru']}, {prof['country_ru']}"
                local_matches.append(
                    HotelLocationSuggestion(
                        dest_id=f"cat-{key}-{idx}",
                        dest_type="city",
                        name=prof["city_ru"],
                        city_name=prof["city_ru"],
                        country=prof["country_ru"],
                        label=full_lbl,
                        hotels_count=98 if key != "new york" else 121,
                        code=prof["iata"],
                        source="catalog_live",
                    )
                )

        if local_matches:
            self._cache.set(cache_key, local_matches)
            return local_matches

        # 3. Public Travelpayouts autocomplete if USE_LIVE_APIS
        if settings.USE_LIVE_APIS:
            try:
                async with httpx.AsyncClient(timeout=3.0) as client:
                    resp = await client.get(
                        "https://autocomplete.travelpayouts.com/places2",
                        params=[("term", q), ("locale", locale), ("types[]", "city")],
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        if isinstance(data, list) and len(data) > 0:
                            live_results: list[HotelLocationSuggestion] = []
                            for idx, item in enumerate(data[:8]):
                                code = item.get("code") or "IST"
                                name = item.get("name") or q
                                country = item.get("country_name") or ""
                                live_results.append(
                                    HotelLocationSuggestion(
                                        dest_id=f"live-{code.lower()}-{idx}",
                                        dest_type="city",
                                        name=name,
                                        city_name=name,
                                        country=country,
                                        label=f"{name}, {country}" if country else name,
                                        hotels_count=98,
                                        code=code,
                                        source="booking_live",
                                    )
                                )
                            self._cache.set(cache_key, live_results)
                            return live_results
            except Exception:
                pass

        dests = mock_provider.get_destinations()
        fallback = [
            HotelLocationSuggestion(
                dest_id=str(20088325 + idx),
                dest_type="city",
                name=d.get("city_ru", "Стамбул"),
                city_name=d.get("city_ru", "Стамбул"),
                country=d.get("country_ru", ""),
                label=d.get("name_ru") or d.get("city_ru", "Стамбул"),
                hotels_count=98,
                code=d.get("airport_code", "IST"),
                source="catalog_live",
            )
            for idx, d in enumerate(dests[:8])
        ]
        return fallback

    async def search_hotels(
        self,
        destination: str | None = None,
        check_in: str | None = None,
        check_out: str | None = None,
        guests: int = 2,
        rooms: int = 1,
        stars: list[int] | None = None,
        meal_plans: list[str] | None = None,
        free_cancellation: bool | None = None,
        hotel_name: str | None = None,
        sort_by: str = "popular",
        bbox: str | None = None,
    ) -> HotelSearchResponse:
        raw_dest = (destination or "Нью-Йорк").strip()
        q_city = raw_dest.split(",")[0].strip()
        nights = self._compute_nights(check_in, check_out)

        # Real hotels from SerpApi (Google Hotels) when a key is configured
        errors: list[dict[str, str]] = []
        if serpapi_provider.is_enabled():
            profile = resolve_city_profile(raw_dest)
            # resolve_city_profile invents a profile for cities it doesn't know; only trust real ones
            known_city = any(profile is p for p in CITY_PROFILES.values())
            center = (profile["lat"], profile["lng"]) if known_city else None
            try:
                live_hotels = await serpapi_provider.search_hotels(
                    city=profile["city_en"] if known_city else q_city,
                    check_in=check_in,
                    check_out=check_out,
                    adults=guests,
                    center=center,
                )
            except SerpApiError as exc:
                logger.warning("SerpApi hotel search failed, using demo catalog: %s", exc)
                errors.append({"provider": "serpapi", "message": str(exc)})
                live_hotels = []

            if live_hotels:
                if center is None:
                    center = (
                        sum(h.coordinates.lat for h in live_hotels) / len(live_hotels),
                        sum(h.coordinates.lng for h in live_hotels) / len(live_hotels),
                    )
                return self._filter_and_sort_hotels(
                    pool=live_hotels,
                    city_label=profile["city_ru"] if known_city else q_city,
                    city_center=HotelCoordinates(lat=center[0], lng=center[1]),
                    source="serpapi_live",
                    stars=stars,
                    meal_plans=meal_plans,
                    free_cancellation=free_cancellation,
                    hotel_name=hotel_name,
                    sort_by=sort_by,
                    bbox=bbox,
                )

        # Fallback: generated demo catalog (no key, quota exhausted or provider error)
        catalog_pool, city_label, city_center = generate_city_hotels(
            destination=raw_dest,
            check_in=check_in,
            check_out=check_out,
            guests=max(1, guests),
            rooms=max(1, rooms),
            nights=nights,
        )
        return self._filter_and_sort_hotels(
            pool=catalog_pool,
            city_label=city_label,
            city_center=city_center,
            source="mock",
            stars=stars,
            meal_plans=meal_plans,
            free_cancellation=free_cancellation,
            hotel_name=hotel_name,
            sort_by=sort_by,
            bbox=bbox,
            errors=errors,
        )

    def _filter_and_sort_hotels(
        self,
        pool: list[HotelItem],
        city_label: str,
        city_center: HotelCoordinates,
        source: str,
        stars: list[int] | None,
        meal_plans: list[str] | None,
        free_cancellation: bool | None,
        hotel_name: str | None,
        sort_by: str,
        bbox: str | None,
        errors: list[dict[str, str]] | None = None,
    ) -> HotelSearchResponse:
        meal_counts = {"RO": 0, "BB": 0, "HB": 0, "FB": 0, "AI": 0}
        star_counts = {"5": 0, "4": 0, "3": 0, "2": 0, "0": 0}
        for h in pool:
            meal_counts[h.meal_plan] = meal_counts.get(h.meal_plan, 0) + 1
            star_counts[str(h.stars)] = star_counts.get(str(h.stars), 0) + 1

        filtered = list(pool)
        if stars and len(stars) > 0:
            filtered = [h for h in filtered if h.stars in stars]
        if meal_plans and len(meal_plans) > 0:
            up = [m.upper() for m in meal_plans]
            filtered = [h for h in filtered if h.meal_plan.upper() in up]
        if free_cancellation is True:
            filtered = [h for h in filtered if h.free_cancellation]
        if hotel_name and hotel_name.strip():
            q_n = hotel_name.strip().lower()
            filtered = [h for h in filtered if q_n in h.name.lower() or q_n in h.address.lower()]
        if bbox and bbox.strip():
            try:
                parts = [float(p) for p in bbox.split(",")]
                if len(parts) == 4:
                    min_lat, min_lng, max_lat, max_lng = parts
                    if abs(min_lat) <= 90 and abs(max_lat) <= 90:
                        in_bounds = [
                            h
                            for h in filtered
                            if min_lat <= h.coordinates.lat <= max_lat and min_lng <= h.coordinates.lng <= max_lng
                        ]
                        if in_bounds:
                            filtered = in_bounds
            except Exception:
                pass

        if sort_by == "price_asc":
            filtered.sort(key=lambda h: h.total_price)
        elif sort_by == "price_desc":
            filtered.sort(key=lambda h: h.total_price, reverse=True)
        elif sort_by == "rating_desc":
            filtered.sort(key=lambda h: h.rating, reverse=True)

        return HotelSearchResponse(
            total_count=len(filtered),
            displayed_count=len(filtered),
            city_label=city_label,
            city_center=city_center,
            source=source,
            facets=HotelFilterFacets(meal_counts=meal_counts, star_counts=star_counts),
            items=filtered,
            errors=errors or [],
        )


booking_hotel_provider = BookingHotelProvider()
