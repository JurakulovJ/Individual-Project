from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = "ok"
    mock_mode: bool = True
    use_live_apis: bool = False
    aviasales_configured: bool = False
    booking_configured: bool = False
    autocomplete_live: bool = False
    active_hotel_providers: list[str] = Field(default_factory=list)
    active_flight_providers: list[str] = Field(default_factory=list)
    deprecated_providers: dict[str, str] = Field(
        default_factory=lambda: {
            "amadeus": "Deprecated (Amadeus Self-Service decommissioned on 2026-07-17; disabled by default)"
        }
    )
