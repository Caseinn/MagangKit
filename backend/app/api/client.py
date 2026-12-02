"""HTTP client for the MagangHub Monev API."""

from collections.abc import Callable

import requests

from app.config import settings

TIMEOUT = 30


class ApiError(Exception):
    """API error carrying the HTTP status code."""

    def __init__(self, status_code: int, message: str):
        """Initialize with a status code and message.

        Args:
            status_code: HTTP status code.
            message: Error message from the API.
        """
        self.status_code = status_code
        super().__init__(f"API {status_code}: {message}")


class ApiClient:
    """HTTP client with Bearer token authentication."""

    def __init__(
        self,
        token: str,
        base_url: str | None = None,
        refresh: Callable[[], str] | None = None,
    ):
        """Initialize the client with an access token.

        Args:
            token: Bearer access token.
            base_url: API base URL; defaults to the configured Monev endpoint.
            refresh: Callback returning a fresh token when the current one is
                rejected with HTTP 401. Omitted to disable automatic refresh.
        """
        self.base_url = base_url or settings.api_base
        self._refresh = refresh
        self.session = requests.Session()
        self.set_token(token)

    def set_token(self, token: str) -> None:
        """Replace the Bearer token used by every later request.

        Args:
            token: New Bearer access token.
        """
        self.session.headers.update({"Authorization": f"Bearer {token}"})

    def get(self, path: str, params: dict | None = None) -> dict:
        """Send a GET request.

        Args:
            path: Endpoint path.
            params: Query parameters.

        Returns:
            Parsed JSON body.
        """
        return self._send(
            lambda: self.session.get(f"{self.base_url}{path}", params=params, timeout=TIMEOUT)
        )

    def post(self, path: str, data: dict) -> dict:
        """Send a POST request.

        Args:
            path: Endpoint path.
            data: JSON payload.

        Returns:
            Parsed JSON body.
        """
        return self._send(
            lambda: self.session.post(f"{self.base_url}{path}", json=data, timeout=TIMEOUT)
        )

    def _send(self, send: Callable[[], requests.Response]) -> dict:
        """Run a request, refreshing the token once on HTTP 401.

        Args:
            send: Callable performing the request with the current token.

        Returns:
            Parsed JSON body.

        Raises:
            ApiError: When the response is not 2xx after any refresh.
        """
        response = send()
        if response.status_code == 401 and self._refresh is not None:
            self.set_token(self._refresh())
            response = send()
        return self._handle(response)

    def _handle(self, response: requests.Response) -> dict:
        """Validate a response and return its JSON body.

        Args:
            response: Response from requests.

        Returns:
            Parsed JSON body.

        Raises:
            ApiError: When the status code is not 2xx.
        """
        try:
            body = response.json()
        except ValueError:
            body = {"raw": response.text}

        if not response.ok:
            message = body.get("message", response.text[:200]) if isinstance(body, dict) else ""
            raise ApiError(response.status_code, message)
        return body
