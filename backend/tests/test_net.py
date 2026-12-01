"""Tests for the network retry helpers."""

import pytest
import requests

import app.utils.net as netmod
from app.api.client import ApiError
from app.utils.net import net_msg, retryable, with_retry


def test_retryable_network_errors():
    assert retryable(requests.exceptions.ConnectionError("putus"))
    assert retryable(requests.exceptions.Timeout("lambat"))


def test_retryable_server_errors():
    assert retryable(ApiError(500, "salah server"))
    assert retryable(ApiError(503, "sibuk"))


def test_not_retryable_errors():
    assert not retryable(ApiError(409, "sudah absen"))
    assert not retryable(ApiError(401, "token salah"))
    assert not retryable(ValueError("lainnya"))


def test_with_retry_succeeds_after_flaky_attempts(monkeypatch):
    monkeypatch.setattr(netmod, "RETRY_DELAY", 0)
    calls = []

    def flaky():
        calls.append(1)
        if len(calls) < 3:
            raise requests.exceptions.ConnectionError("blip")
        return "ok"

    assert with_retry("Tes", flaky) == "ok"
    assert len(calls) == 3


def test_with_retry_gives_up_after_max_attempts(monkeypatch):
    monkeypatch.setattr(netmod, "RETRY_DELAY", 0)
    calls = []

    def always_fail():
        calls.append(1)
        raise requests.exceptions.Timeout("mati")

    with pytest.raises(requests.exceptions.Timeout):
        with_retry("Tes", always_fail)
    assert len(calls) == netmod.MAX_ATTEMPTS


def test_with_retry_skips_retry_for_final_errors(monkeypatch):
    monkeypatch.setattr(netmod, "RETRY_DELAY", 0)
    calls = []

    def fail_409():
        calls.append(1)
        raise ApiError(409, "sudah absen")

    with pytest.raises(ApiError):
        with_retry("Tes", fail_409)
    assert len(calls) == 1


def test_net_msg_timeout():
    assert net_msg(requests.exceptions.Timeout("lambat")) == "[FAIL] Koneksi timeout."


def test_net_msg_connection_error():
    assert net_msg(requests.exceptions.ConnectionError("putus")) == (
        "[FAIL] Gagal terhubung ke server. Cek koneksi internet."
    )
