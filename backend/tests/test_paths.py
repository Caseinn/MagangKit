"""Tests for resource and app-data path resolution."""

import sys
from pathlib import Path

import app.paths as paths

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[2]


def test_is_frozen_is_false_in_development():
    assert paths.is_frozen() is False


def test_resource_dir_is_backend_root_in_development():
    assert paths.resource_dir() == BACKEND_DIR


def test_data_dir_is_repository_root_in_development():
    assert paths.data_dir() == REPO_ROOT


def test_frozen_resource_dir_uses_meipass(monkeypatch, tmp_path):
    monkeypatch.setattr(sys, "frozen", True, raising=False)
    monkeypatch.setattr(sys, "_MEIPASS", str(tmp_path), raising=False)

    assert paths.resource_dir() == tmp_path


def test_frozen_resource_dir_falls_back_to_executable(monkeypatch, tmp_path):
    executable = tmp_path / "MagangKit.exe"
    monkeypatch.setattr(sys, "frozen", True, raising=False)
    monkeypatch.delattr(sys, "_MEIPASS", raising=False)
    monkeypatch.setattr(sys, "executable", str(executable))

    assert paths.resource_dir() == tmp_path


def test_frozen_data_dir_is_local_app_data(monkeypatch, tmp_path):
    monkeypatch.setattr(sys, "frozen", True, raising=False)
    monkeypatch.setenv("LOCALAPPDATA", str(tmp_path))

    target = paths.data_dir()

    assert target == tmp_path / paths.APP_DIR_NAME
    assert target.is_dir()


def test_frozen_data_dir_falls_back_to_home(monkeypatch, tmp_path):
    monkeypatch.setattr(sys, "frozen", True, raising=False)
    monkeypatch.delenv("LOCALAPPDATA", raising=False)
    monkeypatch.setattr(Path, "home", lambda: tmp_path)

    assert paths.data_dir() == tmp_path / "AppData" / "Local" / paths.APP_DIR_NAME
