#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod hub;
mod measure;
mod players;
mod stage;
mod photos;
mod research;
mod storage;
#[cfg(target_os = "linux")]
mod thrift;
mod web;

use hub::{hub, Hub};
use stage::Spot;
use taorus_core::{AppState, BridgeMessage, ProviderError, ProviderId, Reply, Request};
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};

#[tauri::command]
fn get_state(app: AppHandle) -> AppState {
    hub(&app).view()
}

#[tauri::command]
async fn request(app: AppHandle, provider: ProviderId, request: Request) -> Result<Reply, ProviderError> {
    hub(&app).request(&app, provider, request).await
}

// Commands that open windows are async, because creating a window inside a
// synchronous command deadlocks on Windows.
#[tauri::command]
async fn select_provider(app: AppHandle, provider: ProviderId) -> Result<(), String> {
    hub(&app).select(&app, provider).map_err(|e| e.to_string())
}

#[tauri::command]
async fn reload_player(app: AppHandle, provider: ProviderId) -> Result<(), String> {
    hub(&app).reload(&app, provider).map_err(|e| e.to_string())
}

#[tauri::command]
async fn show_player(app: AppHandle, provider: ProviderId, visible: bool) -> Result<(), String> {
    hub(&app).open(&app, provider).map_err(|e| e.to_string())?;
    // The official page needs its own window to itself.
    hub(&app).put_away(&app);
    let Some(w) = players::window(&app, provider) else { return Ok(()) };
    players::seen(&w, visible);
    if visible { w.show().and_then(|_| w.set_focus()) } else { w.hide() }.map_err(|e| e.to_string())
}

/// Shows the moving picture of the active player at a place in our window, or
/// puts it away.
#[tauri::command]
async fn place_video(app: AppHandle, spot: Option<Spot>) -> Result<(), ProviderError> {
    hub(&app).place_video(&app, spot).await
}

#[tauri::command]
async fn fullscreen(window: WebviewWindow, on: bool) -> Result<(), String> {
    window.set_fullscreen(on).map_err(|e| e.to_string())
}

/// The bytes of a cover, for printing it on a record.
#[tauri::command]
async fn cover(url: String) -> Result<tauri::ipc::Response, String> {
    let bytes = tauri::async_runtime::spawn_blocking(move || web::picture(&url)).await.map_err(|e| e.to_string())??;
    Ok(tauri::ipc::Response::new(bytes))
}

/// Asks one of the open databases, for the booklet and the poster.
#[tauri::command]
async fn facts(app: AppHandle, url: String) -> Result<String, String> {
    let shelf = kept(&app)?;
    tauri::async_runtime::spawn_blocking(move || shelf.facts(&url)).await.map_err(|e| e.to_string())?
}
fn kept(app: &AppHandle) -> Result<web::Shelf, String> {
    Ok(web::Shelf(app.path().app_cache_dir().map_err(|e| e.to_string())?.join("sources")))
}

#[tauri::command]
fn forget_facts(app: AppHandle) -> Result<(), String> {
    kept(&app)?.clear().map_err(|e| e.to_string())
}

/// Which keys for research there are. Never the keys themselves.
#[tauri::command]
async fn research_ready() -> Result<research::Ready, String> {
    tauri::async_runtime::spawn_blocking(research::ready).await.map_err(|e| e.to_string())
}
/// Puts a key into the system's vault, or takes it out.
#[tauri::command]
async fn research_key(which: research::Key, key: Option<String>) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || research::keep(which, key.as_deref())).await.map_err(|e| e.to_string())?
}
#[tauri::command]
async fn research(app: AppHandle, question: research::Question, found: tauri::State<'_, Found>) -> Result<Vec<research::Piece>, String> {
    let shelf = kept(&app)?;
    let pieces = tauri::async_runtime::spawn_blocking(move || research::answer(&shelf, &question)).await.map_err(|e| e.to_string())??;
    found.keep(pieces.iter().flat_map(research::Piece::pages));
    Ok(pieces)
}
/// Which photographs from the time of an album the web has. At most ten, each with the page it is on.
#[tauri::command]
async fn photos(app: AppHandle, question: photos::Question, found: tauri::State<'_, Found>) -> Result<Vec<photos::Photo>, String> {
    let shelf = kept(&app)?;
    let list = tauri::async_runtime::spawn_blocking(move || photos::answer(&shelf, &question)).await.map_err(|e| e.to_string())??;
    found.keep(list.iter().flat_map(|p| [p.url.clone(), p.page.clone()]));
    Ok(list)
}
/// The bytes of one of them, and of nothing else.
#[tauri::command]
async fn photograph(url: String, found: tauri::State<'_, Found>) -> Result<tauri::ipc::Response, String> {
    if !found.has(&url) {
        return Err("This is not one of our sources.".into());
    }
    let bytes = tauri::async_runtime::spawn_blocking(move || web::photograph(&url)).await.map_err(|e| e.to_string())??;
    Ok(tauri::ipc::Response::new(bytes))
}
/// Pages and photographs that a search named. Only these may be opened besides the known ones.
#[derive(Default)]
struct Found(std::sync::Mutex<std::collections::HashSet<String>>);
impl Found {
    fn keep(&self, more: impl Iterator<Item = String>) {
        let mut all = self.0.lock().unwrap_or_else(|e| e.into_inner());
        if all.len() > 2000 {
            all.clear();
        }
        all.extend(more);
    }
    fn has(&self, url: &str) -> bool {
        self.0.lock().unwrap_or_else(|e| e.into_inner()).contains(url)
    }
}

/// Opens a source in the person's own browser.
#[tauri::command]
fn open_page(url: String, found: tauri::State<Found>) -> Result<(), String> {
    let named = || found.has(&url).then(|| tauri::Url::parse(&url).ok().filter(|u| u.scheme() == "https")).flatten();
    let page = web::page_at(&url).or_else(named).ok_or("This is not one of our sources.")?;
    open::that_detached(page.as_str()).map_err(|e| e.to_string())
}

#[tauri::command]
fn change_settings(app: AppHandle, change: serde_json::Value) -> Result<(), String> {
    hub(&app).change_settings(&app, change)
}

/// Keeps the result of a service check on this computer and returns where.
#[tauri::command]
fn save_report(app: AppHandle, provider: ProviderId, text: String) -> Result<String, String> {
    storage::save_report(&app, provider, &text).map_err(|e| e.to_string())
}

/// A measuring session, from a start to a stop that the listener chooses.
#[tauri::command]
fn measure_start(app: AppHandle, meter: tauri::State<measure::Meter>) -> Result<String, String> {
    meter.start(&app).map_err(|e| e.to_string())
}

#[tauri::command]
fn measure_note(meter: tauri::State<measure::Meter>, lines: Vec<String>) {
    meter.note(&lines);
}

#[tauri::command]
fn measure_stop(meter: tauri::State<measure::Meter>) -> Result<measure::Raw, String> {
    meter.stop()
}

#[tauri::command]
fn measure_save(app: AppHandle, dir: String, text: String) -> Result<String, String> {
    measure::save(&app, &dir, &text).map_err(|e| e.to_string())
}

/// The only command the official pages may call. The provider comes from the
/// window's label, never from the page.
#[tauri::command]
fn bridge_message(window: WebviewWindow, message: BridgeMessage) {
    if let Some(id) = players::from_label(window.label()) {
        let app = window.app_handle();
        hub(app).receive(app, id, message);
    }
}

fn main() {
    #[cfg(target_os = "linux")]
    thrift::begin();
    // Scripts keep less in reserve, which halves what our own page holds. Said here and not at each window, because all
    // windows must be given the very same. Whoever set it keeps their choice.
    #[cfg(windows)]
    if std::env::var_os("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS").is_none() {
        std::env::set_var("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--js-flags=--optimize-for-size");
    }
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_state, request, select_provider, reload_player, show_player, change_settings, save_report, place_video, fullscreen, cover, facts, forget_facts, research, research_ready, research_key, photos, photograph, open_page, measure_start, measure_note, measure_stop, measure_save, bridge_message
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            let settings = storage::load_settings(&handle);
            // Nothing contacts a provider until the person has read the notice.
            let accepted = settings.accepted_notice;
            app.manage(Hub::new(settings));
            app.manage(measure::Meter::default());
            app.manage(Found::default());
            let start = accepted.then(|| hub(&handle).view().active);

            let main = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("TAORUS")
                .inner_size(1280.0, 820.0)
                .min_inner_size(360.0, 560.0)
                .build()?;
            stage::keep(&main)?;
            let on_close = handle.clone();
            main.on_window_event(move |event| {
                if let WindowEvent::Destroyed = event {
                    hub(&on_close).persist(&on_close);
                    on_close.exit(0);
                }
            });
            if let Some(id) = start {
                hub(&handle).open(&handle, id)?;
            }

            tauri::async_runtime::spawn(async move {
                loop {
                    tokio::time::sleep(std::time::Duration::from_secs(2)).await;
                    hub(&handle).tick(&handle);
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("TAORUS could not start");
}
