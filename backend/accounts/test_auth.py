import pytest
from django.contrib.auth import get_user_model
from django.test import Client

pytestmark = pytest.mark.django_db
TEST_PASSWORD = "Synthetic-test-password-837!"

def token(client):
    response = client.get("/api/auth/session/")
    assert response.status_code == 200
    return response.json()["csrfToken"]

def post(client, endpoint, data, csrf=None, origin=None):
    headers = {}
    if csrf:
        headers["HTTP_X_CSRFTOKEN"] = csrf
    if origin:
        headers["HTTP_ORIGIN"] = origin
    return client.post(f"/api/auth/{endpoint}/", data=data, content_type="application/json", **headers)

def payload(username="test-shopper", password=TEST_PASSWORD):
    return {"username": username, "email": "shopper@example.test", "password": password, "passwordConfirm": password}

def test_register_hashes_password_and_creates_session():
    client = Client(enforce_csrf_checks=True)
    response = post(client, "register", payload(), token(client))
    assert response.status_code == 201
    user = get_user_model().objects.get(username="test-shopper")
    assert user.password != TEST_PASSWORD and user.check_password(TEST_PASSWORD)
    assert response.json()["user"]["username"] == user.username
    assert "password" not in response.json()["user"]
    assert response.cookies["sessionid"]["httponly"]
    assert client.get("/api/auth/me/").status_code == 200

def test_login_and_logout_rotate_session():
    get_user_model().objects.create_user(username="shopper", password=TEST_PASSWORD)
    client = Client(enforce_csrf_checks=True)
    assert client.get("/api/auth/me/").status_code == 401
    result = post(client, "login", {"username": "shopper", "password": TEST_PASSWORD}, token(client))
    assert result.status_code == 200
    assert client.get("/api/auth/me/").json()["user"]["username"] == "shopper"
    assert post(client, "logout", {}, result.json()["csrfToken"]).status_code == 200
    assert client.get("/api/auth/me/").status_code == 401

def test_missing_csrf_rejected_for_anonymous_registration():
    client = Client(enforce_csrf_checks=True)
    token(client)
    assert post(client, "register", payload()).status_code == 403
    assert not get_user_model().objects.filter(username="test-shopper").exists()

def test_wrong_password_rejected():
    get_user_model().objects.create_user(username="shopper", password=TEST_PASSWORD)
    client = Client(enforce_csrf_checks=True)
    assert post(client, "login", {"username":"shopper", "password":"wrong"}, token(client)).status_code == 401

def test_weak_password_and_duplicate_username_rejected():
    get_user_model().objects.create_user(username="existing", password=TEST_PASSWORD)
    client = Client(enforce_csrf_checks=True)
    assert post(client, "register", payload(password="123"), token(client)).status_code == 400
    assert post(client, "register", payload(username="existing"), token(client)).status_code == 400

def test_logout_requires_post_and_csrf():
    client = Client(enforce_csrf_checks=True)
    token(client)
    assert client.get("/api/auth/logout/").status_code == 405
    assert post(client, "logout", {}).status_code == 403

def test_untrusted_origin_rejected():
    client = Client(enforce_csrf_checks=True)
    assert post(client, "register", payload(), token(client), origin="https://evil.example.test").status_code == 403

def test_trusted_vite_origin_can_login(settings):
    settings.CSRF_TRUSTED_ORIGINS = ["http://127.0.0.1:5173"]
    get_user_model().objects.create_user(username="shopper", password=TEST_PASSWORD)
    client = Client(enforce_csrf_checks=True)
    response = post(client, "login", {"username":"shopper","password":TEST_PASSWORD}, token(client), origin="http://127.0.0.1:5173")
    assert response.status_code == 200

def test_no_cache_and_private_profile():
    client = Client(enforce_csrf_checks=True)
    result = client.get("/api/auth/session/")
    assert "no-store" in result.headers["Cache-Control"]
    assert result.json()["user"] is None
    assert client.get("/api/auth/me/").status_code == 401
