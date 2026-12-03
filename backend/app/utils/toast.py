"""Windows toast notifications through the WinRT APIs.

The app runs on Windows for a logged-on user, so a toast needs no third-party
dependency: ``powershell`` can load ``Windows.UI.Notifications`` directly. The
toast is best-effort, because a scheduled task that runs without an interactive
session cannot display one.
"""

import base64
import os
import shutil
import subprocess
import sys
from pathlib import Path
from xml.sax.saxutils import escape

from app.utils.log import log

_ASSETS = Path(__file__).resolve().parents[1] / "assets"
_LOGO = _ASSETS / "toast.png"
_ICON = _ASSETS / "toast.ico"

_AUMID = "MagangKit"

_APP_IDS = (
    _AUMID,
    "MagangKit",
    r"{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe",
)

_AUMID_SCRIPT_LINES = [
    "Add-Type -TypeDefinition @'",
    "using System;",
    "using System.Runtime.InteropServices;",
    "",
    "public static class AumidLink",
    "{",
    "    [StructLayout(LayoutKind.Sequential, Pack = 4)]",
    "    private struct PropertyKey { public Guid fmtid; public int pid; }",
    "",
    "    [StructLayout(LayoutKind.Explicit)]",
    "    private struct PropVariant",
    "    {",
    "        [FieldOffset(0)] public ushort vt;",
    "        [FieldOffset(8)] public IntPtr pointer;",
    "    }",
    "",
    '    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"),',
    "     InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]",
    "    private interface IPropertyStore",
    "    {",
    "        uint GetCount(out uint count);",
    "        uint GetAt(uint index, out PropertyKey key);",
    "        uint GetValue(ref PropertyKey key, out PropVariant value);",
    "        uint SetValue(ref PropertyKey key, ref PropVariant value);",
    "        uint Commit();",
    "    }",
    "",
    '    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]',
    "    private static extern int SHGetPropertyStoreFromParsingName(",
    "        string path, IntPtr parent, int flags, ref Guid iid, out IPropertyStore store);",
    "",
    "    public static void Set(string path, string appId)",
    "    {",
    '        Guid iid = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");',
    "        IPropertyStore store;",
    "        int hr = SHGetPropertyStoreFromParsingName(",
    "            path, IntPtr.Zero, 2, ref iid, out store);",
    "        if (hr != 0) { Marshal.ThrowExceptionForHR(hr); }",
    "        PropertyKey key = new PropertyKey();",
    '        key.fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3");',
    "        key.pid = 5;",
    "        PropVariant value = new PropVariant();",
    "        value.vt = 31;",
    "        value.pointer = Marshal.StringToCoTaskMemUni(appId);",
    "        try { store.SetValue(ref key, ref value); store.Commit(); }",
    "        finally { Marshal.FreeCoTaskMem(value.pointer); }",
    "    }",
    "}",
    "'@",
    "[AumidLink]::Set($env:MAGANGKIT_LNK, $env:MAGANGKIT_AUMID)",
]

_AUMID_SCRIPT = "\n".join(["$ErrorActionPreference = 'Stop'", *_AUMID_SCRIPT_LINES])

_CREATE_SCRIPT = "\n".join(
    [
        "$ErrorActionPreference = 'Stop'",
        "$shell = New-Object -ComObject WScript.Shell",
        "$shortcut = $shell.CreateShortcut($env:MAGANGKIT_LNK)",
        "$shortcut.TargetPath = Join-Path $env:SystemRoot "
        "'System32\\WindowsPowerShell\\v1.0\\powershell.exe'",
        "$shortcut.Arguments = '-NoProfile -NonInteractive -Command exit'",
        "$shortcut.WindowStyle = 7",
        "$shortcut.Description = 'MagangKit'",
        "if (Test-Path $env:MAGANGKIT_ICON) { $shortcut.IconLocation = $env:MAGANGKIT_ICON }",
        "$shortcut.Save()",
        *_AUMID_SCRIPT_LINES,
    ]
)

_SCRIPT = "\n".join(
    [
        "$ErrorActionPreference = 'Stop'",
        "[Windows.UI.Notifications.ToastNotificationManager, "
        "Windows.UI.Notifications, ContentType = WindowsRuntime] > $null",
        "[Windows.Data.Xml.Dom.XmlDocument, "
        "Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] > $null",
        "$document = [Windows.Data.Xml.Dom.XmlDocument]::new()",
        "$document.LoadXml($env:MAGANGKIT_XML)",
        "$toast = [Windows.UI.Notifications.ToastNotification]::new($document)",
        "$notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier("
        "$env:MAGANGKIT_APP_ID)",
        "$notifier.Show($toast)",
    ]
)


def available() -> bool:
    """Report whether this machine can show a Windows toast.

    Returns:
        ``True`` on Windows when ``powershell`` is on the PATH.
    """
    return sys.platform == "win32" and shutil.which("powershell") is not None


def _logo_element() -> str:
    """Return the logo image element when the bundled PNG is present.

    Returns:
        An ``appLogoOverride`` element pointing at the shipped PNG, or an empty
        string when the asset is missing.
    """
    if not _LOGO.is_file():
        return ""
    return f'<image placement="appLogoOverride" hint-crop="circle" src="{escape(_LOGO.as_uri())}"/>'


def _toast_xml(title: str, message: str) -> str:
    """Build a ``ToastGeneric`` payload with a logo and branded attribution.

    Args:
        title: Toast heading.
        message: Toast body.

    Returns:
        A toast XML document with the optional logo, title, body, and an
        ``MagangKit`` attribution line.
    """
    return (
        '<toast><visual><binding template="ToastGeneric">'
        f"{_logo_element()}"
        f"<text>{escape(title)}</text>"
        f"<text>{escape(message)}</text>"
        '<text placement="attribution">MagangKit</text>'
        "</binding></visual></toast>"
    )


def _run(args: list[str], env: dict[str, str]) -> subprocess.CompletedProcess:
    """Run the toast script without opening a console window.

    Args:
        args: PowerShell command line.
        env: Extra environment variables carrying the payload and app id.

    Returns:
        The completed process, whether or not it succeeded.
    """
    return subprocess.run(
        args,
        capture_output=True,
        text=True,
        check=False,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        env={**os.environ, **env},
    )


_registered = False


def _shortcut_path() -> Path | None:
    """Return the Start Menu shortcut that registers the app id.

    Windows only shows a toast for an app id backed by a Start Menu shortcut.

    Returns:
        The shortcut path, or None when ``APPDATA`` is not set.
    """
    appdata = os.environ.get("APPDATA")
    if not appdata:
        return None
    return Path(appdata) / "Microsoft" / "Windows" / "Start Menu" / "Programs" / "MagangKit.lnk"


def _run_script(script: str, shortcut: Path) -> bool:
    """Run one registration script without opening a console window.

    Args:
        script: PowerShell script to run.
        shortcut: Shortcut the script operates on.

    Returns:
        ``True`` when PowerShell exited cleanly, ``False`` otherwise.
    """
    encoded = base64.b64encode(script.encode("utf-16-le")).decode("ascii")
    args = ["powershell", "-NoProfile", "-NonInteractive", "-EncodedCommand", encoded]
    env = {
        "MAGANGKIT_AUMID": _AUMID,
        "MAGANGKIT_ICON": str(_ICON),
        "MAGANGKIT_LNK": str(shortcut),
    }
    try:
        result = _run(args, env)
    except OSError as exc:
        log(f"[WARN] Registrasi notifikasi Windows gagal: {exc}")
        return False
    if result.returncode != 0:
        log(f"[WARN] Registrasi notifikasi Windows gagal: {result.stderr.strip()}")
        return False
    return True


def _ensure_registered() -> bool:
    """Give the toast its own app id through the Start Menu shortcut.

    An existing shortcut, such as the one the installer creates, only has its
    ``AppUserModelID`` property set so its target is never rewritten. A missing
    shortcut is created first, then tagged with the same app id.

    Returns:
        ``True`` when the shortcut carries the app id after the attempt,
        ``False`` when the registration script could not run.
    """
    global _registered
    if _registered:
        return True
    shortcut = _shortcut_path()
    if shortcut is None:
        return False
    script = _AUMID_SCRIPT if shortcut.is_file() else _CREATE_SCRIPT
    _registered = _run_script(script, shortcut)
    return _registered


def show(title: str, message: str) -> bool:
    """Show a Windows toast notification.

    Args:
        title: Toast heading.
        message: Toast body.

    Returns:
        ``True`` when Windows accepted the toast, ``False`` otherwise. The
        caller never has to handle an exception.
    """
    if not available():
        return False
    _ensure_registered()
    encoded = base64.b64encode(_SCRIPT.encode("utf-16-le")).decode("ascii")
    args = ["powershell", "-NoProfile", "-NonInteractive", "-EncodedCommand", encoded]
    payload = _toast_xml(title, message)
    last_error = ""
    for app_id in _APP_IDS:
        env = {"MAGANGKIT_APP_ID": app_id, "MAGANGKIT_XML": payload}
        try:
            result = _run(args, env)
        except OSError as exc:
            last_error = str(exc)
            continue
        if result.returncode == 0:
            return True
        last_error = result.stderr.strip()
    if last_error:
        log(f"[WARN] Notifikasi Windows gagal: {last_error}")
    return False
