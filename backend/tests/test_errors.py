"""Tests for the user-facing error classifier."""

from app.api.client import ApiError
from app.utils.errors import GENERIC_ERROR, UserError, user_error_text


def test_user_error_passes_through():
    assert user_error_text(UserError("Kredensial belum diatur")) == "Kredensial belum diatur"


def test_value_error_passes_through():
    assert user_error_text(ValueError("Jam absen tidak valid")) == "Jam absen tidak valid"


def test_api_error_message_is_replaced_by_status():
    message = user_error_text(ApiError(500, "Traceback: internal detail"))
    assert "internal" not in message
    assert message == "Server MagangHub sedang bermasalah. Coba lagi nanti."


def test_unexpected_error_is_hidden():
    message = user_error_text(RuntimeError("secret stack detail"))
    assert message == GENERIC_ERROR
    assert "secret" not in message
