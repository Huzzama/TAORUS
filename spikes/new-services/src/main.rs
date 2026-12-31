#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
// Throwaway test: can the official pages of Spotify, Apple Music and Deezer play
// while hidden behind our own window?
use std::{fs, io::Write, sync::Mutex};
use tauri::{utils::config::BackgroundThrottlingPolicy, webview::NewWindowResponse, Emitter, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

const PLAYERS: [(&str, &str, &str); 3] = [
    ("spotify", "Spotify (official page)", "https://open.spotify.com/"),
    ("apple", "Apple Music (official page)", "https://music.apple.com/"),
    ("deezer", "Deezer (official page)", "https://www.deezer.com/"),
];
const ACTIONS: [&str; 5] = ["test", "play", "pause", "nexttrack", "previoustrack"];

struct Log(Mutex<fs::File>);

fn write(app: &tauri::AppHandle, line: &serde_json::Value) {
    if let Ok(mut f) = app.state::<Log>().0.lock() {
        let _ = writeln!(f, "{line}");
    }
}

/// Called by the hidden pages. The label comes from Tauri, not from the page.
#[tauri::command]
fn report(window: WebviewWindow, state: serde_json::Value) {
    let msg = serde_json::json!({ "player": window.label(), "state": state });
    // Only the results of the test are kept, not what is played.
    if msg["state"]["kind"] == "step" {
        write(window.app_handle(), &msg);
    }
    let _ = window.app_handle().emit_to("panel", "player", msg);
}

#[tauri::command]
fn command(app: tauri::AppHandle, player: String, action: String) -> Result<(), String> {
    if !ACTIONS.contains(&action.as_str()) {
        return Err("unknown action".into());
    }
    let w = app.get_webview_window(&player).ok_or("no such player")?;
    w.eval(format!("window.__taorus && window.__taorus('{action}')"))
        .map_err(|e| e.to_string())
}

/// Loads a page the first time it is asked for, so that memory can be measured one by one.
#[tauri::command]
async fn show_player(app: tauri::AppHandle, player: String, visible: bool) -> Result<(), String> {
    let (label, title, url) = PLAYERS.into_iter().find(|p| p.0 == player).ok_or("no such player")?;
    let w = match app.get_webview_window(label) {
        Some(w) => w,
        None => open(&app, label, title, url).map_err(|e| e.to_string())?,
    };
    if visible { w.show().and_then(|_| w.set_focus()) } else { w.hide() }.map_err(|e| e.to_string())
}

fn open(app: &tauri::AppHandle, label: &str, title: &str, url: &str) -> Result<WebviewWindow, Box<dyn std::error::Error>> {
    let builder = WebviewWindowBuilder::new(app, label, WebviewUrl::External(url.parse()?))
        .title(title)
        .inner_size(1200.0, 800.0)
        .visible(false)
        // macOS may otherwise put a hidden page to sleep.
        .background_throttling(BackgroundThrottlingPolicy::Disabled)
        // Signing in may open a small window of the service.
        .on_new_window(|url, _| if url.scheme() == "https" { NewWindowResponse::Allow } else { NewWindowResponse::Deny })
        .initialization_script(include_str!("bridge.js"));
    // The web view leaves out which Safari it belongs to, and some services refuse it then.
    #[cfg(target_os = "macos")]
    let builder = match std::process::Command::new("/usr/bin/defaults").args(["read", "/Applications/Safari.app/Contents/Info", "CFBundleShortVersionString"]).output() {
        Ok(o) if o.status.success() => builder.user_agent(&format!("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/{} Safari/605.1.15", String::from_utf8_lossy(&o.stdout).trim())),
        _ => builder,
    };
    let w = builder.build()?;
    // WebKitGTK keeps DRM support off by default. Turn it on so the check is fair.
    #[cfg(target_os = "linux")]
    w.with_webview(|v| {
        use webkit2gtk::{SettingsExt, WebViewExt};
        if let Some(s) = v.inner().settings() { s.set_enable_encrypted_media(true); }
    })?;
    // Closing a player window only hides it, so sign-in and playback survive.
    let keep = w.clone();
    w.on_window_event(move |e| {
        if let tauri::WindowEvent::CloseRequested { api, .. } = e {
            api.prevent_close();
            let _ = keep.hide();
        }
    });
    Ok(w)
}

#[tauri::command]
fn save_log(app: tauri::AppHandle, note: String) -> String {
    write(&app, &serde_json::json!({ "note": note }));
    log_path(&app).display().to_string()
}

fn log_path(app: &tauri::AppHandle) -> std::path::PathBuf {
    app.path().app_local_data_dir().expect("data dir").join("results.jsonl")
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![report, command, show_player, save_log])
        .setup(|app| {
            let h = app.handle().clone();
            let path = log_path(&h);
            fs::create_dir_all(path.parent().unwrap())?;
            app.manage(Log(Mutex::new(fs::File::create(&path)?)));
            write(&h, &serde_json::json!({ "os": std::env::consts::OS, "webview": tauri::webview_version().unwrap_or_default() }));
            let panel = WebviewWindowBuilder::new(app, "panel", WebviewUrl::App("index.html".into()))
                .title("TAORUS new services test")
                .inner_size(860.0, 640.0);
            let panel = panel.build()?;
            panel.on_window_event(move |e| {
                if let tauri::WindowEvent::Destroyed = e { h.exit(0) }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("run");
}
