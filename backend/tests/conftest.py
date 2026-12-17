import pytest

from app.core.config import settings


@pytest.fixture(autouse=True)
def _no_real_serpapi_calls(monkeypatch):
    """Tests must never call the real SerpApi, even if backend/.env has a key."""
    monkeypatch.setattr(settings, "SERPAPI_API_KEY", "")
