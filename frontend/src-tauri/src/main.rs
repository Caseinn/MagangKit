#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    fs,
    io::{Error, ErrorKind},
    path::{Path, PathBuf},
    process::{Child, Command},
    sync::Mutex,
    thread::sleep,
    time::{Duration, Instant},
};

use tauri::{Manager, RunEvent, WebviewUrl, WebviewWindowBuilder};

const WINDOW_LABEL: &str = "main";
const PORT_FILE_NAME: &str = "auto-absen-desktop-port.json";
const ENGINE_DIR: &str = "auto-absen-engine";
const ENGINE_EXE: &str = "auto-absen-engine.exe";
const STARTUP_TIMEOUT: Duration = Duration::from_secs(20);
const POLL_INTERVAL: Duration = Duration::from_millis(100);
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

struct EngineState(Mutex<Option<Child>>);

fn port_file_path() -> PathBuf {
    std::env::temp_dir().join(PORT_FILE_NAME)
}

fn read_port(path: &Path) -> Option<u16> {
    let text = fs::read_to_string(path).ok()?;
    let value: serde_json::Value = serde_json::from_str(&text).ok()?;
    value
        .get("port")?
        .as_u64()
        .and_then(|port| u16::try_from(port).ok())
}

fn wait_for_port(path: &Path) -> Result<u16, Error> {
    let deadline = Instant::now() + STARTUP_TIMEOUT;
    while Instant::now() < deadline {
        if let Some(port) = read_port(path) {
            return Ok(port);
        }
        sleep(POLL_INTERVAL);
    }
    Err(Error::new(
        ErrorKind::TimedOut,
        "Server aplikasi tidak siap tepat waktu",
    ))
}

fn engine_path(app: &tauri::AppHandle) -> Result<PathBuf, Box<dyn std::error::Error>> {
    if let Ok(custom) = std::env::var("AUTOABSEN_ENGINE") {
        return Ok(PathBuf::from(custom));
    }
    let dir = app.path().resource_dir()?.join(ENGINE_DIR);
    Ok(dir.join(ENGINE_EXE))
}

fn spawn_engine(app: &tauri::AppHandle) -> Result<Child, Box<dyn std::error::Error>> {
    let port_file = port_file_path();
    let _ = fs::remove_file(&port_file);
    let mut command = Command::new(engine_path(app)?);
    command.args([
        "app",
        "--port-file",
        port_file.to_string_lossy().as_ref(),
    ]);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    Ok(command.spawn()?)
}

fn check_for_updates(app: tauri::AppHandle) {
    use tauri_plugin_updater::UpdaterExt;

    tauri::async_runtime::spawn(async move {
        let Ok(updater) = app.updater() else {
            return;
        };
        let Ok(Some(update)) = updater.check().await else {
            return;
        };
        if update.download_and_install(|_, _| {}, || {}).await.is_ok() {
            app.restart();
        }
    });
}

fn main() {
    let mut builder = tauri::Builder::default();

    builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
        if let Some(window) = app.get_webview_window(WINDOW_LABEL) {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
        }
    }));

    builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(EngineState(Mutex::new(None)))
        .setup(|app| {
            let handle = app.handle().clone();
            let child = spawn_engine(&handle)?;
            *app.state::<EngineState>().0.lock().unwrap() = Some(child);

            let port = wait_for_port(&port_file_path())?;
            let url = format!("http://127.0.0.1:{port}").parse()?;
            WebviewWindowBuilder::new(app, WINDOW_LABEL, WebviewUrl::External(url))
                .title("Auto Absen")
                .inner_size(1200.0, 800.0)
                .min_inner_size(900.0, 600.0)
                .build()?;

            check_for_updates(handle);
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("failed to build Auto Absen")
        .run(|app, event| {
            if let RunEvent::Exit = event {
                let child = app.state::<EngineState>().0.lock().unwrap().take();
                if let Some(mut child) = child {
                    let _ = child.kill();
                }
            }
        });
}
