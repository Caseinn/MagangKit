# -*- mode: python ; coding: utf-8 -*-
"""PyInstaller build for the Auto Absen engine sidecar.

The sidecar serves the App API, runs the worker pool, and executes the CLI
actions the Windows scheduler calls. It is built as an onedir bundle so a
scheduled run never re-extracts to a temporary directory.
"""

from pathlib import Path

from PyInstaller.utils.hooks import collect_submodules

BACKEND_DIR = Path(SPECPATH).resolve()
REPO_DIR = BACKEND_DIR.parent
FRONTEND_DIST = REPO_DIR / "frontend" / "dist"

datas = [
    (str(BACKEND_DIR / "app" / "assets"), "app/assets"),
]
if FRONTEND_DIST.is_dir():
    datas.append((str(FRONTEND_DIST), "frontend/dist"))

hiddenimports = [
    "keyring.backends.Windows",
    "keyring.backends.null",
    *collect_submodules("uvicorn"),
]

analysis = Analysis(
    [str(BACKEND_DIR / "main.py")],
    pathex=[str(BACKEND_DIR)],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)

pyz = PYZ(analysis.pure)

exe = EXE(
    pyz,
    analysis.scripts,
    [],
    exclude_binaries=True,
    name="auto-absen-engine",
    debug=False,
    strip=False,
    upx=False,
    console=False,
    icon=str(BACKEND_DIR / "app" / "assets" / "toast.ico"),
)

coll = COLLECT(
    exe,
    analysis.binaries,
    analysis.datas,
    strip=False,
    upx=False,
    name="auto-absen-engine",
)
