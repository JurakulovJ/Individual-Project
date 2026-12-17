import time
from abc import ABC, abstractmethod
from typing import Any

from app.schemas.booking import (
    FlightPlaceSuggestion,
    FlightSearchResponse,
    HotelLocationSuggestion,
    HotelSearchResponse,
)


class TTLCache:
    """
    Lightweight thread-safe in-memory TTL cache to preserve external API rate limits.
    """

    def __init__(self, default_ttl_seconds: int = 300) -> None:
        self.default_ttl = default_ttl_seconds
        self._store: dict[str, tuple[float, Any]] = {}

    def get(self, key: str) -> Any | None:
        entry = self._store.get(key)
        if not entry:
            return None
        expires_at, val = entry
        if time.time() > expires_at:
            self._store.pop(key, None)
            return None
        return val

    def set(self, key: str, value: Any, ttl: int | None = None) -> None:
        exp = time.time() + (ttl if ttl is not None else self.default_ttl)
        self._store[key] = (exp, value)


class BaseFlightProvider(ABC):
    @abstractmethod
    async def autocomplete_places(self, term: str, locale: str = "ru") -> list[FlightPlaceSuggestion]:
        raise NotImplementedError

    @abstractmethod
    async def search_flights(
        self,
        origin: str | None = None,
        destination: str | None = None,
        departure_date: str | None = None,
        return_date: str | None = None,
        airline: str | None = None,
        stops: str = "all",
        baggage_included: bool = False,
        outbound_dep_max: int = 1435,
        outbound_arr_max: int = 1435,
        return_dep_max: int = 1435,
        return_arr_max: int = 1435,
        sort_by: str = "cheapest",
    ) -> FlightSearchResponse:
        raise NotImplementedError


class BaseHotelProvider(ABC):
    @abstractmethod
    async def search_locations(self, query: str, locale: str = "ru") -> list[HotelLocationSuggestion]:
        raise NotImplementedError

    @abstractmethod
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
        raise NotImplementedError
