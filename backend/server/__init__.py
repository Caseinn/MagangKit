"""Local App API served over HTTP.

The API shells out to ``backend/main.py`` for every engine read and write; it
never imports the engine package directly.
"""

from server.main import app, create_app

__all__ = ["app", "create_app"]
