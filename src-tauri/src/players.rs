//! The official web players, each in a window that stays hidden until the
//! person needs it, for example to sign in.

use std::sync::atomic::{AtomicU32, Ordering};
use taorus_core::ProviderId;
use tauri::{
    webview::{NewWindowFeatures, NewWindowResponse},
    AppHandle, Manager, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent, Wry,
};

struct Site {
    label: &'static str,
    title: &'static str,
    home: &'static str,
    bridge: &'static str,
}

fn site(id: ProviderId) -> Site {
    match id {
        ProviderId::YoutubeMusic => Site {
            label: "player-youtube-music",
            title: "YouTube Music, official page. Close this window to return to TAORUS",
            home: "https://music.youtube.com/",
            bridge: include_str!("../../bridge/dist/youtube.js"),
        },
        ProviderId::Tidal => Site {
            label: "player-tidal",
            title: "TIDAL, official page. Close this window to return to TAORUS",
            home: "https://tidal.com/",
            bridge: include_str!("../../bridge/dist/tidal.js"),
        },
        ProviderId::Deezer => Site {
            label: "player-deezer",
            title: "Deezer, official page. Close this window to return to TAORUS",
            // Signed out, Deezer's first page is an advertisement without a player. This one has it.
            // Without "en" Deezer sends the listener to the language of the computer.
            home: "https://www.deezer.com/en/channels/explore",
            bridge: include_str!("../../bridge/dist/deezer.js"),
        },
        ProviderId::Spotify => Site {
            label: "player-spotify",
            title: "Spotify, official page. Close this window to return to TAORUS",
            home: "https://open.spotify.com/",
            bridge: include_str!("../../bridge/dist/spotify.js"),
        },
        ProviderId::AppleMusic => Site {
            label: "player-apple-music",
            title: "Apple Music, official page. Close this window to return to TAORUS",
            home: "https://music.apple.com/",
            bridge: include_str!("../../bridge/dist/apple.js"),
        },
    }
}

pub fn home(id: ProviderId) -> Url {
    site(id).home.parse().expect("built-in address")
}

pub fn from_label(label: &str) -> Option<ProviderId> {
    ProviderId::ALL.into_iter().find(|id| site(*id).label == label)
}

pub fn window(app: &AppHandle, id: ProviderId) -> Option<WebviewWindow> {
    app.get_webview_window(site(id).label)
}

/// What Safari on this Mac calls itself. The web view is the same engine from
/// the same system, so this adds the missing version and claims nothing else.
#[cfg(target_os = "macos")]
fn safari() -> String {
    use objc2_foundation::{ns_string, NSBundle, NSString};
    let version = NSBundle::bundleWithPath(ns_string!("/Applications/Safari.app"))
        .and_then(|b| b.objectForInfoDictionaryKey(ns_string!("CFBundleShortVersionString")))
        .and_then(|v| v.downcast::<NSString>().ok())
        .map(|v| v.to_string())
        .filter(|v| v.starts_with(|c: char| c.is_ascii_digit()) && v.chars().all(|c| c.is_ascii_digit() || c == '.'))
        .unwrap_or_else(|| "18.0".into());
    format!("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/{version} Safari/605.1.15")
}

/// The pages where Google, Apple and Facebook ask who you are. A service's own
/// sign-in page opens them in a second window and waits for the answer there.
fn signs_in(url: &Url) -> bool {
    url.scheme() == "https"
        && url.port().is_none()
        && matches!(url.host_str(), Some("accounts.google.com" | "appleid.apple.com" | "www.facebook.com" | "web.facebook.com"))
}

/// Opens that second window. Anything else a page wants to open stays closed,
/// and so does everything while the official page is out of sight.
fn second(app: &AppHandle, id: ProviderId, url: Url, features: NewWindowFeatures) -> NewWindowResponse<Wry> {
    static COUNT: AtomicU32 = AtomicU32::new(0);
    let seen = window(app, id).is_some_and(|w| w.is_visible().unwrap_or(false));
    if !seen || !signs_in(&url) {
        return NewWindowResponse::Deny;
    }
    close_second(app, id);
    let label = format!("{}{}", second_label(id), COUNT.fetch_add(1, Ordering::Relaxed));
    let builder = WebviewWindowBuilder::new(app, label, WebviewUrl::External("about:blank".parse().expect("built-in address")))
        .window_features(features)
        .title(format!("Sign in with {}", url.host_str().unwrap_or_default()))
        .inner_size(520.0, 700.0)
        .on_navigation(|url| matches!(url.scheme(), "https" | "about" | "blob"));
    #[cfg(target_os = "macos")]
    let builder = builder.user_agent(&safari());
    match builder.build() {
        Ok(window) => NewWindowResponse::Create { window },
        Err(_) => NewWindowResponse::Deny,
    }
}

fn second_label(id: ProviderId) -> String {
    format!("sign-in-{}-", site(id).label)
}

/// Its work is done once the service's page moves on.
fn close_second(app: &AppHandle, id: ProviderId) {
    let label = second_label(id);
    for (_, w) in app.webview_windows().into_iter().filter(|(l, _)| l.starts_with(&label)) {
        let _ = w.close();
    }
}

/// Tells the page whether anybody can see it, so that it stops drawing when nobody can.
pub fn seen(window: &WebviewWindow, yes: bool) {
    let _ = window.eval(format!("window.__taorusSeen && window.__taorusSeen({yes})"));
}

/// Asks a page that slept to report at once.
pub fn greet(window: &WebviewWindow) {
    let _ = window.eval("window.__taorusHere && window.__taorusHere()");
}

pub fn create(app: &AppHandle, id: ProviderId) -> tauri::Result<()> {
    let site = site(id);
    // No custom browser arguments: on Windows every window that shares a data
    // folder needs identical ones, or WebView2 refuses to start (0x8007139F).
    let builder = WebviewWindowBuilder::new(app, site.label, WebviewUrl::External(home(id)))
        .title(site.title)
        .inner_size(1180.0, 800.0)
        .visible(false)
        // macOS may otherwise put a page that nobody sees to sleep, and the music with it.
        .background_throttling(tauri::utils::config::BackgroundThrottlingPolicy::Disabled)
        .on_navigation({
            let (app, home) = (app.clone(), home(id));
            move |url| {
                // The page is back at the service itself, so any sign-in is over.
                if url.host_str() == home.host_str() {
                    close_second(&app, id);
                }
                matches!(url.scheme(), "https" | "about" | "blob")
            }
        })
        .on_new_window({
            let app = app.clone();
            move |url, features| second(&app, id, url, features)
        })
        .initialization_script(site.bridge);
    // Sign-in pages, too, only trust a browser that says what it is.
    // YouTube Music sends its "not optimized for your browser" page to a web
    // view that does not say which Safari it belongs to. macOS leaves that out.
    #[cfg(target_os = "macos")]
    let builder = if id == ProviderId::Tidal { builder } else { builder.user_agent(&safari()) };
    let window = builder.build()?;

    // WebKitGTK keeps protected playback off by default. Turning it on only
    // allows what the system already supports.
    #[cfg(target_os = "linux")]
    window.with_webview(|view| {
        use webkit2gtk::{SettingsExt, WebViewExt};
        if let Some(settings) = view.inner().settings() {
            settings.set_enable_encrypted_media(true);
        }
    })?;

    crate::stage::keep(&window)?;

    // Closing the official page only hides it, so music and sign-in survive.
    let keep = window.clone();
    window.on_window_event(move |event| match event {
        WindowEvent::CloseRequested { api, .. } => {
            api.prevent_close();
            let _ = keep.hide();
            seen(&keep, false);
        }
        WindowEvent::Destroyed => {
            let app = keep.app_handle().clone();
            tauri::async_runtime::spawn(async move {
                // Its name is free only once the window is really gone.
                tokio::time::sleep(std::time::Duration::from_millis(300)).await;
                crate::hub::hub(&app).gone(&app, id);
            });
        }
        _ => {}
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_sign_in_pages_get_a_second_window() {
        let ok = |s: &str| signs_in(&s.parse().unwrap());
        for good in ["https://accounts.google.com/v3/signin/identifier?x=1", "https://appleid.apple.com/auth/authorize", "https://www.facebook.com/login.php"] {
            assert!(ok(good), "{good}");
        }
        for bad in ["http://accounts.google.com/", "https://accounts.google.com.evil.example/", "https://accounts.google.com:8443/", "https://ads.example/", "about:blank"] {
            assert!(!ok(bad), "{bad}");
        }
    }
}
