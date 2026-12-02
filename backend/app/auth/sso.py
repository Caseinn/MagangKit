"""SSO authentication for Kemnaker Monev API."""

import contextlib
import os
import re
import time
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import requests

from app.api.client import TIMEOUT
from app.auth.credentials import (
    clear_cached_token,
    get_password,
    get_username,
    read_cached_token,
    store_cached_token,
)
from app.config import PROJECT_DIR, settings
from app.utils.errors import UserError

TOKEN_TTL_SECONDS = 20 * 60
LOGIN_LOCK_FILE = Path(PROJECT_DIR) / ".login.lock"
LOGIN_LOCK_TIMEOUT = 45
LOGIN_LOCK_STALE_SECONDS = 60

_token_cache: dict[str, tuple[str, float]] = {}


def clear_token_cache() -> None:
    """Forget every cached access token, forcing the next call to re-login."""
    _token_cache.clear()
    clear_cached_token()


def _cached_token(username: str) -> str | None:
    """Return a still-valid cached token for ``username``, if any.

    A token is first looked up in process memory, then in the shared OS keyring
    entry so every engine worker reuses the login another worker already did.

    Args:
        username: Username the token belongs to.

    Returns:
        The cached token, or None when absent or expired.
    """
    entry = _token_cache.get(username)
    if entry is not None:
        token, expires_at = entry
        if expires_at > time.monotonic():
            return token
        _token_cache.pop(username, None)
    shared = read_cached_token(username)
    if shared is None:
        return None
    token, expires_at = shared
    if expires_at <= time.time():
        return None
    _token_cache[username] = (token, time.monotonic() + TOKEN_TTL_SECONDS)
    return token


def _store_token(username: str, token: str) -> None:
    """Cache a token in memory and in the shared keyring entry.

    Args:
        username: Username the token belongs to.
        token: Access token to cache.
    """
    _token_cache[username] = (token, time.monotonic() + TOKEN_TTL_SECONDS)
    store_cached_token(username, token, time.time() + TOKEN_TTL_SECONDS)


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


def get_access_token(username: str = "", password: str = "", force: bool = False) -> str:
    """Return a Monev access token, reusing a cached one when possible.

    Stored-credential callers reuse a cached token until it expires so a single
    app session does not repeat the five-step SSO login on every action. An
    explicit credential (the login form) always authenticates, and ``force``
    bypasses the cache after a token is rejected upstream.

    Args:
        username: Username to authenticate. Empty uses the stored credential.
        password: Password to authenticate. Empty uses the stored credential.
        force: Ignore the cached token and authenticate again.

    Returns:
        Access token for the Monev API.

    Raises:
        UserError: When any login step fails.
    """
    explicit = bool(username or password)
    resolved_username = username or get_username()
    if not resolved_username:
        raise UserError("Kredensial Siapkerja belum diatur. Buka Pengaturan untuk mengisi.")
    if explicit:
        resolved_password = password or get_password()
        if not resolved_password:
            raise UserError("Kredensial Siapkerja belum diatur. Buka Pengaturan untuk mengisi.")
        return _login(resolved_username, resolved_password)

    if not force:
        cached = _cached_token(resolved_username)
        if cached is not None:
            return cached

    with _login_lock():
        if force:
            shared = _shared_token(resolved_username)
            if shared is not None:
                return shared
        else:
            cached = _cached_token(resolved_username)
            if cached is not None:
                return cached
        resolved_password = get_password()
        if not resolved_password:
            raise UserError("Kredensial Siapkerja belum diatur. Buka Pengaturan untuk mengisi.")
        token = _login(resolved_username, resolved_password)
        _store_token(resolved_username, token)
        return token


def _shared_token(username: str) -> str | None:
    """Return a token another worker just refreshed, if still valid.

    Args:
        username: Username the token must belong to.

    Returns:
        The shared token, or None when absent or expired.
    """
    shared = read_cached_token(username)
    if shared is None:
        return None
    token, expires_at = shared
    if expires_at <= time.time():
        return None
    _token_cache[username] = (token, time.monotonic() + TOKEN_TTL_SECONDS)
    return token


@contextlib.contextmanager
def _login_lock():
    """Serialize logins across engine workers with an exclusive lock file.

    Only one worker logs in at a time; the others wait, then reuse the shared
    token. A stale lock older than ``LOGIN_LOCK_STALE_SECONDS`` is reclaimed.
    The lock fails open: if it cannot be acquired, the caller still logs in.

    Yields:
        Control to the guarded block.
    """
    deadline = time.monotonic() + LOGIN_LOCK_TIMEOUT
    handle = None
    while True:
        try:
            handle = os.open(LOGIN_LOCK_FILE, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            break
        except FileExistsError:
            try:
                age = time.time() - LOGIN_LOCK_FILE.stat().st_mtime
                if age > LOGIN_LOCK_STALE_SECONDS:
                    LOGIN_LOCK_FILE.unlink(missing_ok=True)
                    continue
            except OSError:
                pass
            if time.monotonic() >= deadline:
                break
            time.sleep(0.05)
        except OSError:
            break
    try:
        yield
    finally:
        if handle is not None:
            try:
                os.close(handle)
            except OSError:
                pass
            try:
                LOGIN_LOCK_FILE.unlink(missing_ok=True)
            except OSError:
                pass


def _login(username: str, password: str) -> str:
    """Run the five-step SSO login and return a fresh access token.

    Args:
        username: Username to authenticate.
        password: Password to authenticate.

    Returns:
        Access token for the Monev API.

    Raises:
        UserError: When any login step fails.
    """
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
