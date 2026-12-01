"""Tests for configuration file resolution."""

from pathlib import Path

from app.config import ENV_FILE


def test_env_file_sits_at_repository_root():
    """`.env` loads from the repository root regardless of the working directory."""
    repo_root = Path(__file__).resolve().parents[2]

    assert ENV_FILE == repo_root / ".env"
