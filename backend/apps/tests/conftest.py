import pytest
from rest_framework.test import APIClient


@pytest.fixture(autouse=True)
def _reset_throttle_cache(settings):
    """Evita que el rate limit de login contamine otros tests."""
    from django.core.cache import cache

    rates = dict(settings.REST_FRAMEWORK.get("DEFAULT_THROTTLE_RATES", {}))
    rates["login"] = "1000/min"
    settings.REST_FRAMEWORK = {**settings.REST_FRAMEWORK, "DEFAULT_THROTTLE_RATES": rates}
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def auth_client():
    """Cliente autenticado como el usuario dado vía JWT."""

    def _factory(user):
        client = APIClient()
        response = client.post(
            "/api/v1/auth/login/",
            {"username": user.username, "password": "ClinicaAngry1"},
            format="json",
        )
        assert response.status_code == 200, response.data
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        return client

    return _factory
