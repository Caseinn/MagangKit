"""SSO authentication for Kemnaker Monev API."""

import re
from urllib.parse import parse_qs, urlparse

import requests

from app.api.client import TIMEOUT
from app.auth.credentials import get_password, get_username
from app.config import settings
from app.utils.errors import UserError


def _extract_csrf(html: str) -> str:
    """Extract the CSRF token from the SSO login page.

    Args:
        html: Login page HTML.

    Returns:
        CSRF token value.

    Raises:
        UserError: When the token is missing from the page.
    """
    match = re.search(r'<meta name="csrf-token" content="([^"]+)"', html)
    if not match:
        raise UserError("CSRF token tidak ditemukan di halaman login")
    return match.group(1)


def get_access_token(username: str = "", password: str = "") -> str:
    """Log in to Kemnaker SSO and obtain a Monev access token.

    Args:
        username: Username to authenticate. Empty uses the stored credential.
        password: Password to authenticate. Empty uses the stored credential.

    Returns:
        Access token for the Monev API.

    Raises:
        UserError: When any login step fails.
    """
    username = username or get_username()
    password = password or get_password()
    if not username or not password:
        raise UserError("Kredensial Siapkerja belum diatur. Buka Pengaturan untuk mengisi.")

    session = requests.Session()

    response = session.get(
        f"{settings.api_base}/auth/login",
        headers={"Accept": "application/json", "X-Requested-With": "XMLHttpRequest"},
        timeout=TIMEOUT,
    )
    if not response.ok:
        raise UserError(f"Gagal membuka halaman login (HTTP {response.status_code})")
    sso_url = response.text.strip().strip('"')
    state = parse_qs(urlparse(sso_url).query).get("state", [None])[0]

    sso_page = session.get(sso_url, timeout=TIMEOUT)
    if not sso_page.ok:
        raise UserError(f"Gagal membuka halaman SSO (HTTP {sso_page.status_code})")
    csrf = _extract_csrf(sso_page.text)

    login_response = session.post(
        f"{settings.auth_base}/auth/login",
        json={"username": username, "password": password},
        headers={
            "X-CSRF-TOKEN": csrf,
            "X-Requested-With": "XMLHttpRequest",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        timeout=TIMEOUT,
    )
    if login_response.status_code != 200:
        raise UserError(login_response.json().get("message", "Login gagal"))

    redirect_uri = login_response.json().get("data", {}).get("redirect_uri")
    if not redirect_uri:
        raise UserError("Redirect URI tidak ditemukan pada respons login.")

    callback = session.get(redirect_uri, allow_redirects=True, timeout=TIMEOUT)
    codes = parse_qs(urlparse(callback.url).query).get("code")
    if not codes:
        raise UserError("Kode otorisasi tidak ditemukan pada redirect.")

    token_response = session.get(
        f"{settings.api_base}/auth/login/callback",
        params={"code": codes[0], "state": state},
        headers={"Accept": "application/json", "X-Requested-With": "XMLHttpRequest"},
        timeout=TIMEOUT,
    )
    if not token_response.ok:
        raise UserError(f"Callback login gagal (HTTP {token_response.status_code})")
    body = token_response.json()
    token = body.get("access_token") or body.get("data", {}).get("access_token")
    if not token:
        raise UserError("Gagal mendapatkan access token")
    return token
