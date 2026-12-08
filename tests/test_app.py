
import pytest
import requests

from app import app


# =====================================
# PASSGUARD AUTOMATED TESTING
# =====================================


@pytest.fixture
def client():

    app.config["TESTING"] = True

    with app.test_client() as client:
        yield client


# TEST 1 - Homepage

def test_homepage(client):

    response = client.get("/")

    assert response.status_code == 200


# TEST 2 - Website content

def test_website_content(client):

    response = client.get("/")

    assert b"PassGuard" in response.data

    assert b"Password Security Analyzer" in response.data


# TEST 3 - CSS file

def test_css_file(client):

    response = client.get("/static/css/style.css")

    assert response.status_code == 200

    assert response.mimetype == "text/css"

    assert len(response.data) > 0


# TEST 4 - JavaScript file

def test_javascript_file(client):

    response = client.get("/static/js/script.js")

    assert response.status_code == 200

    assert response.mimetype in [
        "application/javascript",
        "text/javascript"
    ]

    assert len(response.data) > 0


# TEST 5 - Common password database

def test_common_password_database(client):

    response = client.get("/api/common-passwords")

    assert response.status_code == 200

    assert isinstance(response.get_json(), list)

    assert len(response.get_json()) > 0


# TEST 6 - Invalid hash prefix

def test_invalid_hash_prefix(client):

    response = client.get("/api/breach/INVALID")

    assert response.status_code == 400


# TEST 7 - Short hash prefix

def test_short_hash_prefix(client):

    response = client.get("/api/breach/ABC")

    assert response.status_code == 400


# TEST 8 - Invalid hexadecimal characters

def test_invalid_hexadecimal(client):

    response = client.get("/api/breach/ZZZZZ")

    assert response.status_code == 400


# TEST 9 - Valid breach API response

def test_breach_api(client, monkeypatch):

    fake_response = "A" * 35 + ":100\n"

    monkeypatch.setattr(
        "app.check_breach_range",
        lambda prefix: fake_response
    )

    response = client.get("/api/breach/ABCDE")

    assert response.status_code == 200

    assert response.mimetype == "text/plain"

    assert response.get_data(as_text=True) == fake_response


# TEST 10 - API connection failure

def test_breach_api_failure(client, monkeypatch):

    def mock_failure(prefix):

        raise requests.RequestException(
            "Connection failed"
        )

    monkeypatch.setattr(
        "app.check_breach_range",
        mock_failure
    )

    response = client.get("/api/breach/ABCDE")

    assert response.status_code == 503


# TEST 11 - MIME security header

def test_nosniff_header(client):

    response = client.get("/")

    assert response.headers.get(
        "X-Content-Type-Options"
    ) == "nosniff"


# TEST 12 - Clickjacking protection

def test_frame_protection(client):

    response = client.get("/")

    assert response.headers.get(
        "X-Frame-Options"
    ) == "DENY"


# TEST 13 - Referrer policy

def test_referrer_policy(client):

    response = client.get("/")

    assert response.headers.get(
        "Referrer-Policy"
    ) == "no-referrer"


# TEST 14 - Cache control

def test_cache_control(client):

    response = client.get("/")

    assert response.headers.get(
        "Cache-Control"
    ) == "no-store"


# TEST 15 - Content Security Policy

def test_content_security_policy(client):

    response = client.get("/")

    csp = response.headers.get(
        "Content-Security-Policy", ""
    )

    assert "default-src 'self'" in csp

    assert "script-src 'self'" in csp

    assert "frame-ancestors 'none'" in csp


# TEST 16 - Invalid page

def test_page_not_found(client):

    response = client.get("/invalid-page")

    assert response.status_code == 404


# TEST 17 - Unsupported HTTP method

def test_invalid_http_method(client):

    response = client.post("/")

    assert response.status_code == 405
