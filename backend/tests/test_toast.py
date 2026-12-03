"""Tests for the Windows toast helper."""

import base64
from pathlib import Path

import app.utils.toast as toast


class _Result:
    """A minimal completed-process stand-in."""

    def __init__(self, returncode: int = 0, stderr: str = ""):
        self.returncode = returncode
        self.stderr = stderr


def test_available_is_false_off_windows(monkeypatch):
    monkeypatch.setattr(toast.sys, "platform", "linux")
    monkeypatch.setattr(toast.shutil, "which", lambda name: "powershell")
    assert toast.available() is False


def test_available_is_false_without_powershell(monkeypatch):
    monkeypatch.setattr(toast.sys, "platform", "win32")
    monkeypatch.setattr(toast.shutil, "which", lambda name: None)
    assert toast.available() is False


def test_toast_xml_escapes_and_attributes():
    xml = toast._toast_xml("A <b>", "x & y")
    assert "A &lt;b&gt;" in xml
    assert "x &amp; y" in xml
    assert '<text placement="attribution">MagangKit</text>' in xml


def test_toast_xml_includes_logo():
    xml = toast._toast_xml("Judul", "Pesan")
    assert 'placement="appLogoOverride"' in xml
    assert toast._LOGO.as_uri() in xml


def test_toast_xml_skips_missing_logo(monkeypatch):
    monkeypatch.setattr(toast, "_LOGO", toast._LOGO.with_name("missing.png"))
    xml = toast._toast_xml("Judul", "Pesan")
    assert "appLogoOverride" not in xml


def _decoded_script(args):
    encoded = args[args.index("-EncodedCommand") + 1]
    return base64.b64decode(encoded).decode("utf-16-le")


def test_ensure_registered_tags_existing_shortcut_without_recreating(monkeypatch, tmp_path):
    monkeypatch.setenv("APPDATA", str(tmp_path))
    shortcut = tmp_path / "Microsoft" / "Windows" / "Start Menu" / "Programs" / "MagangKit.lnk"
    shortcut.parent.mkdir(parents=True)
    shortcut.write_text("", encoding="utf-8")
    monkeypatch.setattr(toast, "_registered", False)
    seen = []
    monkeypatch.setattr(
        toast, "_run", lambda args, env: seen.append(_decoded_script(args)) or _Result()
    )
    assert toast._ensure_registered() is True
    assert len(seen) == 1
    assert "CreateShortcut" not in seen[0]
    assert "[AumidLink]::Set" in seen[0]


def test_ensure_registered_creates_shortcut(monkeypatch, tmp_path):
    monkeypatch.setenv("APPDATA", str(tmp_path))
    monkeypatch.setattr(toast, "_registered", False)
    seen = {}

    def _run(args, env):
        seen.update(env)
        shortcut = Path(env["MAGANGKIT_LNK"])
        shortcut.parent.mkdir(parents=True, exist_ok=True)
        shortcut.write_text("", encoding="utf-8")
        return _Result()

    monkeypatch.setattr(toast, "_run", _run)
    assert toast._ensure_registered() is True
    assert seen["MAGANGKIT_AUMID"] == toast._AUMID
    assert seen["MAGANGKIT_ICON"] == str(toast._ICON)


def test_show_encodes_script_and_payload(monkeypatch):
    monkeypatch.setattr(toast, "available", lambda: True)
    seen = {}

    def _run(args, env):
        seen["args"] = args
        seen["env"] = env
        return _Result()

    monkeypatch.setattr(toast, "_run", _run)
    assert toast.show("Judul", "Pesan") is True
    assert "-EncodedCommand" in seen["args"]
    assert "<text>Judul</text>" in seen["env"]["MAGANGKIT_XML"]
    assert "<text>Pesan</text>" in seen["env"]["MAGANGKIT_XML"]
    assert seen["env"]["MAGANGKIT_APP_ID"] == toast._APP_IDS[0]


def test_show_falls_back_to_powershell_app_id(monkeypatch):
    monkeypatch.setattr(toast, "available", lambda: True)
    seen = []

    def _run(args, env):
        seen.append(env["MAGANGKIT_APP_ID"])
        return _Result(returncode=1 if len(seen) < len(toast._APP_IDS) else 0)

    monkeypatch.setattr(toast, "_run", _run)
    assert toast.show("Judul", "Pesan") is True
    assert seen == list(toast._APP_IDS)


def test_show_reports_failure(monkeypatch):
    monkeypatch.setattr(toast, "available", lambda: True)
    monkeypatch.setattr(toast, "_run", lambda args, env: _Result(returncode=1, stderr="gagal"))
    assert toast.show("Judul", "Pesan") is False


def test_show_survives_missing_powershell(monkeypatch):
    monkeypatch.setattr(toast, "available", lambda: True)

    def _raise(args, env):
        raise OSError("powershell tidak ditemukan")

    monkeypatch.setattr(toast, "_run", _raise)
    assert toast.show("Judul", "Pesan") is False
