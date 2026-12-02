"""Tests for the desktop server entry point."""

import json

import server.desktop as desktop


def test_free_port_returns_a_bindable_port():
    port = desktop.free_port()

    assert 0 < port < 65536


def test_desktop_server_starts_answers_and_stops():
    server = desktop.DesktopServer(port=0)
    try:
        port = server.start()
        assert desktop.is_healthy(port) is True
    finally:
        server.stop()

    assert server._thread is None


def test_desktop_server_stop_leaves_no_running_thread():
    server = desktop.DesktopServer(port=0)
    server.start()
    thread = server._thread

    server.stop()

    assert thread is not None and not thread.is_alive()


def test_is_healthy_is_false_for_closed_port():
    port = desktop.free_port()

    assert desktop.is_healthy(port) is False


def test_running_port_reads_instance_file(monkeypatch, tmp_path):
    instance = tmp_path / "instance.json"
    instance.write_text(json.dumps({"port": 12345}), encoding="utf-8")
    monkeypatch.setattr(desktop, "INSTANCE_FILE", instance)
    monkeypatch.setattr(desktop, "is_healthy", lambda port, host=desktop.HOST: port == 12345)

    assert desktop.running_port() == 12345


def test_running_port_ignores_dead_instance(monkeypatch, tmp_path):
    instance = tmp_path / "instance.json"
    instance.write_text(json.dumps({"port": 12345}), encoding="utf-8")
    monkeypatch.setattr(desktop, "INSTANCE_FILE", instance)
    monkeypatch.setattr(desktop, "is_healthy", lambda port, host=desktop.HOST: False)

    assert desktop.running_port() is None


def test_running_port_is_none_without_instance_file(monkeypatch, tmp_path):
    monkeypatch.setattr(desktop, "INSTANCE_FILE", tmp_path / "missing.json")

    assert desktop.running_port() is None


def test_run_refuses_a_second_instance(monkeypatch, capsys):
    monkeypatch.setattr(desktop, "running_port", lambda: 43210)

    assert desktop.run() == 1
    assert json.loads(capsys.readouterr().out)["port"] == 43210


def test_ensure_stdio_fills_missing_streams(monkeypatch, tmp_path):
    monkeypatch.setattr(desktop.sys, "stdout", None)
    monkeypatch.setattr(desktop.sys, "stderr", None)
    monkeypatch.setattr(desktop.tempfile, "gettempdir", lambda: str(tmp_path))

    desktop._ensure_stdio()
    try:
        assert desktop.sys.stdout is not None
        assert desktop.sys.stderr is not None
        assert desktop.sys.stdout is desktop.sys.stderr
    finally:
        desktop.sys.stdout.close()
