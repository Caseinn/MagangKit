"""HTTP client for the MagangHub Monev API."""

import requests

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

    def __init__(self, token: str, base_url: str | None = None):
        """Initialize the client with an access token.

        Args:
            token: Bearer access token.
            base_url: API base URL; defaults to the configured Monev endpoint.
        """
        from app.config import settings

        self.base_url = base_url or settings.api_base
        self.session = requests.Session()
        self.session.headers.update(
            {
                "Accept": "application/json",
                "Content-Type": "application/json",
                "Authorization": f"Bearer {token}",
            }
        )

    def get(self, path: str, params: dict | None = None) -> dict:
        """Send a GET request.

        Args:
            path: Endpoint path.
            params: Query parameters.

        Returns:
            Parsed JSON body.
        """
        response = self.session.get(f"{self.base_url}{path}", params=params, timeout=TIMEOUT)
        return self._handle(response)

    def post(self, path: str, data: dict) -> dict:
        """Send a POST request.

        Args:
            path: Endpoint path.
            data: JSON payload.

        Returns:
            Parsed JSON body.
        """
        response = self.session.post(f"{self.base_url}{path}", json=data, timeout=TIMEOUT)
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
