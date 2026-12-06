"""Tests de autenticación: registro, login, refresh, logout, health y formato de errores."""

import pytest

from apps.tests.factories import AdminFactory, PatientUserFactory

pytestmark = [pytest.mark.django_db, pytest.mark.regresion]


class TestHealth:
    def test_health_public(self, api_client):
        response = api_client.get("/api/v1/health/")
        assert response.status_code == 200
        assert response.data["status"] == "ok"


class TestRegister:
    @pytest.mark.smoke
    def test_register_creates_patient(self, api_client):
        response = api_client.post(
            "/api/v1/auth/register/",
            {
                "firstName": "Ana",
                "lastName": "Perú",
                "email": "ana@mail.com",
                "username": "ana",
                "password": "Secreto1",
            },
            format="json",
        )
        assert response.status_code == 201
        assert response.data["role"] == "patient"
        assert response.data["firstName"] == "Ana"
        # Debe existir el perfil de paciente.
        from apps.patients.models import PatientProfile

        assert PatientProfile.objects.filter(user__username="ana").exists()

    def test_register_rejects_weak_password(self, api_client):
        # Menos de 8 caracteres -> falla por longitud (política unificada: mínimo 8)
        response = api_client.post(
            "/api/v1/auth/register/",
            {"firstName": "Ana", "lastName": "Peru", "email": "ana@mail.com", "username": "ana", "password": "Abc12"},
            format="json",
        )
        assert response.status_code == 400
        assert "password" in response.data.get("fieldErrors", {})

    def test_register_rejects_password_without_uppercase(self, api_client):
        response = api_client.post(
            "/api/v1/auth/register/",
            {
                "firstName": "Ana",
                "lastName": "Peru",
                "email": "ana2@mail.com",
                "username": "ana2",
                "password": "secreto12",
            },
            format="json",
        )
        assert response.status_code == 400
        assert "may" in str(response.data["fieldErrors"]["password"]).lower()

    def test_register_duplicate_email(self, api_client):
        from apps.tests.factories import UserFactory

        UserFactory(email="dup@mail.com")
        response = api_client.post(
            "/api/v1/auth/register/",
            {"firstName": "A", "lastName": "B", "email": "dup@mail.com", "username": "otro", "password": "Secreto1"},
            format="json",
        )
        assert response.status_code == 400
        assert "correo" in str(response.data["fieldErrors"]["email"])


class TestLogin:
    @pytest.mark.smoke
    def test_login_returns_tokens_and_user(self, api_client):
        admin = AdminFactory()
        response = api_client.post(
            "/api/v1/auth/login/",
            {"username": admin.username, "password": "ClinicaAngry1"},
            format="json",
        )
        assert response.status_code == 200
        assert "access" in response.data and "refresh" in response.data
        assert response.data["user"]["username"] == admin.username
        assert response.data["user"]["role"] == "admin"

    def test_login_wrong_password(self, api_client):
        AdminFactory(username="adminx")
        response = api_client.post(
            "/api/v1/auth/login/",
            {"username": "adminx", "password": "incorrecta1"},
            format="json",
        )
        assert response.status_code == 401

    def test_login_inactive_user_forbidden(self, api_client):
        user = PatientUserFactory()
        user.is_active = False
        user.save()
        response = api_client.post(
            "/api/v1/auth/login/",
            {"username": user.username, "password": "ClinicaAngry1"},
            format="json",
        )
        assert response.status_code in (401, 403)


class TestRefreshAndLogout:
    def test_refresh_rotates_token(self, api_client):
        admin = AdminFactory()
        login = api_client.post(
            "/api/v1/auth/login/",
            {"username": admin.username, "password": "ClinicaAngry1"},
            format="json",
        )
        refresh = login.data["refresh"]
        response = api_client.post("/api/v1/auth/refresh/", {"refresh": refresh}, format="json")
        assert response.status_code == 200
        assert "access" in response.data

    def test_logout_returns_204(self, api_client):
        admin = AdminFactory()
        login = api_client.post(
            "/api/v1/auth/login/",
            {"username": admin.username, "password": "ClinicaAngry1"},
            format="json",
        )
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        refresh = login.data["refresh"]
        response = api_client.post("/api/v1/auth/logout/", {"refresh": refresh}, format="json")
        assert response.status_code == 204

    def test_refresh_token_reuse_after_logout_rejected(self, api_client):
        """VULN-01 / SG-05 / RG-10: refresh revocado no debe emitir nuevo access."""
        admin = AdminFactory()
        login = api_client.post(
            "/api/v1/auth/login/",
            {"username": admin.username, "password": "ClinicaAngry1"},
            format="json",
        )
        refresh = login.data["refresh"]
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        logout = api_client.post("/api/v1/auth/logout/", {"refresh": refresh}, format="json")
        assert logout.status_code == 204

        response = api_client.post("/api/v1/auth/refresh/", {"refresh": refresh}, format="json")
        assert response.status_code == 401


class TestLoginThrottling:
    def test_login_rate_limited_returns_429(self, api_client):
        """VULN-03 / SG-04: límite de intentos en login."""
        from django.core.cache import cache
        from rest_framework.throttling import ScopedRateThrottle

        from apps.authentication.views import LoginView

        class TightLoginThrottle(ScopedRateThrottle):
            scope = "login"
            def get_rate(self):
                return "3/min"

        cache.clear()
        original = LoginView.throttle_classes
        LoginView.throttle_classes = [TightLoginThrottle]
        try:
            for _ in range(3):
                api_client.post(
                    "/api/v1/auth/login/",
                    {"username": "nouser", "password": "badpass1"},
                    format="json",
                )
            response = api_client.post(
                "/api/v1/auth/login/",
                {"username": "nouser", "password": "badpass1"},
                format="json",
            )
            assert response.status_code == 429
        finally:
            LoginView.throttle_classes = original
            cache.clear()


class TestErrorFormat:
    def test_validation_error_shape(self, api_client):
        response = api_client.post("/api/v1/auth/login/", {"username": "", "password": ""}, format="json")
        assert response.status_code == 401 or response.status_code == 400
        assert "detail" in response.data


class TestMe:
    def test_me_returns_profile(self, auth_client):
        user = PatientUserFactory()
        client = auth_client(user)
        response = client.get("/api/v1/users/me/")
        assert response.status_code == 200
        assert response.data["username"] == user.username

    def test_me_patch(self, auth_client):
        user = PatientUserFactory()
        client = auth_client(user)
        response = client.patch("/api/v1/users/me/", {"phone": "999888777"}, format="json")
        assert response.status_code == 200
        assert response.data["phone"] == "999888777"

    def test_me_requires_auth(self, api_client):
        response = api_client.get("/api/v1/users/me/")
        assert response.status_code == 401
