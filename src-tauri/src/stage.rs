//! Shows the official player's own picture inside the TAORUS window.
//!
//! A music video is never copied or decoded by us. The view that already plays
//! it, normally in a hidden window, is moved on top of our interface at the
//! place the interface asks for, and moved back afterwards. The music does not
//! stop, and copy protection and adverts work as the service intends.
//!
//! Every function that touches a view runs on the main thread.

use crate::{measure::Traffic, players};
use serde::Deserialize;
use std::{cell::RefCell, collections::HashMap, sync::Arc};
use taorus_core::ProviderId;
use tauri::{AppHandle, Manager, WebviewWindow};

/// A place in our window, in the interface's own pixels.
#[derive(Clone, Copy, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Spot {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    /// The picture's own height. When controls slide over its lower edge the
    /// view gets shorter and the picture keeps its size.
    pub full_height: f64,
}

thread_local! {
    static VIEWS: RefCell<HashMap<String, view::View>> = RefCell::default();
}

/// Remembers a window's view, so that it can be moved later.
pub fn keep(window: &WebviewWindow) -> tauri::Result<()> {
    let label = window.label().to_owned();
    window.with_webview(move |w| {
        VIEWS.with_borrow_mut(|all| {
            all.insert(label, view::View::new(&w));
        });
    })
}

/// Lets go of a view and closes its window.
pub fn close(app: &AppHandle, id: ProviderId) {
    let Some(player) = players::window(app, id) else { return };
    let _ = app.run_on_main_thread(move || {
        VIEWS.with_borrow_mut(|all| all.remove(player.label()));
        let _ = player.destroy();
    });
}

fn with_views(app: &AppHandle, id: ProviderId, run: impl FnOnce(&view::View, &view::View, f64) + Send + 'static) {
    let Some(player) = players::window(app, id) else { return };
    let scale = app.get_webview_window("main").and_then(|w| w.scale_factor().ok()).unwrap_or(1.0);
    let label = player.label().to_owned();
    let _ = app.run_on_main_thread(move || {
        VIEWS.with_borrow(|all| {
            if let (Some(main), Some(player)) = (all.get("main"), all.get(&label)) {
                run(main, player, scale);
            }
        });
    });
}

pub fn show(app: &AppHandle, id: ProviderId, spot: Spot) {
    let sound = [spot.x, spot.y, spot.width, spot.height].iter().all(|v| v.is_finite());
    if sound && spot.width >= 1.0 && spot.height >= 1.0 {
        with_views(app, id, move |main, player, scale| player.lay_over(main, spot, scale));
    }
}

pub fn hide(app: &AppHandle, id: ProviderId) {
    with_views(app, id, |_, player, _| player.go_home());
}

/// Puts a view that is not needed now to sleep. The page keeps everything it
/// knows, but takes no processor time and gives back what memory it can.
/// `done` hears whether it worked. Only WebView2 offers this.
pub fn sleep(app: &AppHandle, id: ProviderId, done: impl FnOnce(bool) + Send + 'static) {
    with_views(app, id, move |_, player, _| player.sleep(Box::new(done)));
}

/// Asks a view to give back memory that it can load again, while it goes on
/// working. For the page of the service in use when nothing plays and nobody asks.
pub fn ease(app: &AppHandle, id: ProviderId, on: bool) {
    with_views(app, id, move |_, player, _| player.ease(on));
}

pub fn wake(app: &AppHandle, id: ProviderId) {
    with_views(app, id, |_, player, _| player.wake());
}

/// Tells which process draws what, by process number.
pub fn processes(app: &AppHandle, done: impl FnOnce(HashMap<u32, String>) + Send + 'static) {
    let _ = app.run_on_main_thread(move || {
        VIEWS.with_borrow(|all| {
            if let Some(main) = all.get("main") {
                main.processes(Box::new(done));
            }
        });
    });
}

/// Counts what a page loads, without looking at what it is. Only WebView2 tells.
pub fn listen(app: &AppHandle, id: ProviderId, into: Arc<Traffic>) {
    with_views(app, id, move |_, player, _| player.listen(into));
}

pub fn deafen(app: &AppHandle, id: ProviderId) {
    with_views(app, id, |_, player, _| player.deafen());
}

/// GTK has a container made for this, which also works on Wayland, where
/// windows cannot be placed by an application.
#[cfg(target_os = "linux")]
mod view {
    use super::{Arc, HashMap, Spot, Traffic};
    use gtk::prelude::*;
    use std::{cell::Cell, rc::Rc};

    pub struct View {
        web: webkit2gtk::WebView,
        home: Option<gtk::Overlay>,
        /// Where a view lying over this one goes.
        guest: Rc<Cell<Option<gtk::gdk::Rectangle>>>,
    }

    impl View {
        /// Puts an overlay between the window and its view.
        pub fn new(w: &tauri::webview::PlatformWebview) -> Self {
            let web = w.inner();
            let guest = Rc::new(Cell::new(None));
            let place = guest.clone();
            let home = web.parent().and_then(|p| p.downcast::<gtk::Box>().ok()).map(|frame| {
                let overlay = gtk::Overlay::new();
                // Without this GTK gives a view the size it once had, and it never shrinks.
                overlay.connect_get_child_position(move |_, _| place.get());
                frame.remove(&web);
                overlay.add(&web);
                frame.pack_start(&overlay, true, true, 0);
                overlay.show();
                overlay
            });
            Self { web, home, guest }
        }

        pub fn lay_over(&self, main: &View, spot: Spot, _scale: f64) {
            let Some(target) = &main.home else { return };
            let px = |v: f64| v.round() as i32;
            main.guest.set(Some(gtk::gdk::Rectangle::new(px(spot.x), px(spot.y), px(spot.width), px(spot.height))));
            if self.web.parent().as_ref() != Some(target.upcast_ref()) {
                self.leave();
                target.add_overlay(&self.web);
            }
            target.queue_resize();
            self.web.show();
        }

        pub fn go_home(&self) {
            let Some(home) = &self.home else { return };
            if self.web.parent().as_ref() == Some(home.upcast_ref()) {
                return;
            }
            self.leave();
            home.add(&self.web);
        }

        pub fn sleep(&self, done: Box<dyn FnOnce(bool)>) {
            done(false);
        }

        pub fn wake(&self) {}
        pub fn ease(&self, _on: bool) {}

        pub fn processes(&self, _done: Box<dyn FnOnce(HashMap<u32, String>)>) {}
        pub fn listen(&self, _into: Arc<Traffic>) {}
        pub fn deafen(&self) {}

        fn leave(&self) {
            if let Some(parent) = self.web.parent().and_then(|p| p.downcast::<gtk::Container>().ok()) {
                parent.remove(&self.web);
            }
        }
    }
}

/// WebView2 draws into a child window, which may be handed to another parent.
#[cfg(windows)]
mod view {
    use super::{Arc, HashMap, Spot, Traffic};
    use std::{
        cell::{Cell, RefCell},
        rc::Rc,
        sync::atomic::Ordering,
    };
    use webview2_com::{
        take_pwstr, CallDevToolsProtocolMethodCompletedHandler, DevToolsProtocolEventReceivedEventHandler, GetProcessExtendedInfosCompletedHandler,
        Microsoft::Web::WebView2::Win32::{
            ICoreWebView2Controller, ICoreWebView2DevToolsProtocolEventReceiver, ICoreWebView2Environment13, ICoreWebView2ProcessExtendedInfo, ICoreWebView2_19, ICoreWebView2_2, ICoreWebView2_3,
            COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL, COREWEBVIEW2_PROCESS_KIND, COREWEBVIEW2_PROCESS_KIND_BROWSER,
            COREWEBVIEW2_PROCESS_KIND_GPU, COREWEBVIEW2_PROCESS_KIND_RENDERER, COREWEBVIEW2_PROCESS_KIND_UTILITY,
        },
        TrySuspendCompletedHandler,
    };
    use windows::core::{Interface, BOOL, HSTRING, PWSTR};
    use windows::Win32::{
        Foundation::{HWND, RECT},
        UI::WindowsAndMessaging::{GetClientRect, GetParent, SetParent, SetWindowPos, HWND_TOP, SWP_NOACTIVATE, SWP_SHOWWINDOW},
    };

    pub struct View {
        controller: ICoreWebView2Controller,
        /// The child window WebView2 draws into.
        pane: HWND,
        home: HWND,
        /// What is heard while a session is measured.
        ears: RefCell<Vec<(ICoreWebView2DevToolsProtocolEventReceiver, i64)>>,
    }

    /// Takes over a text that WebView2 has allocated.
    fn text(read: impl FnOnce(*mut PWSTR) -> windows::core::Result<()>) -> String {
        let mut t = PWSTR::null();
        match read(&mut t) {
            Ok(()) => take_pwstr(t),
            Err(_) => String::new(),
        }
    }

    impl View {
        pub fn new(w: &tauri::webview::PlatformWebview) -> Self {
            let controller = w.controller();
            let mut pane = HWND::default();
            let home = unsafe {
                let _ = controller.ParentWindow(&mut pane);
                GetParent(pane).unwrap_or_default()
            };
            Self { controller, pane, home, ears: RefCell::default() }
        }

        fn put(&self, parent: HWND, x: i32, y: i32, width: i32, height: i32) {
            unsafe {
                if GetParent(self.pane).ok() != Some(parent) && SetParent(self.pane, Some(parent)).is_err() {
                    return;
                }
                let _ = SetWindowPos(self.pane, Some(HWND_TOP), x, y, width, height, SWP_NOACTIVATE | SWP_SHOWWINDOW);
                let _ = self.controller.SetBounds(RECT { left: 0, top: 0, right: width, bottom: height });
                let _ = self.controller.SetIsVisible(true);
                let _ = self.controller.NotifyParentWindowPositionChanged();
            }
        }

        pub fn lay_over(&self, main: &View, spot: Spot, scale: f64) {
            let px = |v: f64| (v * scale).round() as i32;
            self.put(main.home, px(spot.x), px(spot.y), px(spot.width), px(spot.height));
        }

        pub fn go_home(&self) {
            let mut room = RECT::default();
            if unsafe { GetClientRect(self.home, &mut room) }.is_ok() {
                self.put(self.home, 0, 0, room.right, room.bottom);
            }
        }

        fn thrift(&self, level: COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL) {
            unsafe {
                if let Ok(web) = self.controller.CoreWebView2().and_then(|w| w.cast::<ICoreWebView2_19>()) {
                    let _ = web.SetMemoryUsageTargetLevel(level);
                }
            }
        }

        pub fn ease(&self, on: bool) {
            self.thrift(if on { COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW } else { COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL });
        }

        pub fn sleep(&self, done: Box<dyn FnOnce(bool)>) {
            // The handler hears it later, or this returns an error and it never does.
            let done = Rc::new(Cell::new(Some(done)));
            let answer = done.clone();
            let handler = TrySuspendCompletedHandler::create(Box::new(move |result, asleep| {
                if let Some(done) = answer.take() {
                    done(result.is_ok() && asleep);
                }
                Ok(())
            }));
            let asked = unsafe {
                self.controller
                    .SetIsVisible(false)
                    .and_then(|()| self.controller.CoreWebView2())
                    .and_then(|w| w.cast::<ICoreWebView2_3>())
                    .and_then(|w| w.TrySuspend(&handler))
            };
            self.thrift(COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW);
            if asked.is_err() {
                if let Some(done) = done.take() {
                    done(false);
                }
            }
        }

        pub fn wake(&self) {
            self.thrift(COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL);
            unsafe {
                if let Ok(web) = self.controller.CoreWebView2().and_then(|w| w.cast::<ICoreWebView2_3>()) {
                    let _ = web.Resume();
                }
                let _ = self.controller.SetIsVisible(true);
            }
        }

        pub fn processes(&self, done: Box<dyn FnOnce(HashMap<u32, String>)>) {
            let handler = GetProcessExtendedInfosCompletedHandler::create(Box::new(move |_, all| {
                let mut found = HashMap::new();
                if let Some(all) = all {
                    unsafe {
                        let mut count = 0;
                        all.Count(&mut count)?;
                        for n in 0..count {
                            let one = all.GetValueAtIndex(n)?;
                            let info = one.ProcessInfo()?;
                            let (mut pid, mut kind) = (0, COREWEBVIEW2_PROCESS_KIND::default());
                            info.ProcessId(&mut pid)?;
                            info.Kind(&mut kind)?;
                            let name = match kind {
                                COREWEBVIEW2_PROCESS_KIND_BROWSER => "browser".into(),
                                COREWEBVIEW2_PROCESS_KIND_GPU => "graphics".into(),
                                COREWEBVIEW2_PROCESS_KIND_UTILITY => "utility".into(),
                                COREWEBVIEW2_PROCESS_KIND_RENDERER => format!("page {}", owner(&one).unwrap_or_default()).trim().into(),
                                _ => "other".into(),
                            };
                            found.insert(pid as u32, name);
                        }
                    }
                }
                done(found);
                Ok(())
            }));
            let _ = unsafe { self.controller.CoreWebView2().and_then(|w| w.cast::<ICoreWebView2_2>()).and_then(|w| w.Environment()).and_then(|e| e.cast::<ICoreWebView2Environment13>()).and_then(|e| e.GetProcessExtendedInfos(&handler)) };
        }

        pub fn listen(&self, into: Arc<Traffic>) {
            if !self.ears.borrow().is_empty() {
                return;
            }
            let Ok(web) = (unsafe { self.controller.CoreWebView2() }) else { return };
            let mut ears = vec![];
            for (event, n) in [("Network.loadingFinished", 0), ("Network.requestServedFromCache", 1), ("Network.loadingFailed", 2)] {
                let into = into.clone();
                let handler = DevToolsProtocolEventReceivedEventHandler::create(Box::new(move |_, args| {
                    match n {
                        0 => {
                            // Three numbers: which request, when, and how many bytes came over the network.
                            let json = args.map(|a| text(|t| unsafe { a.ParameterObjectAsJson(t) })).unwrap_or_default();
                            let bytes = serde_json::from_str::<serde_json::Value>(&json).ok().and_then(|v| v["encodedDataLength"].as_f64()).unwrap_or(0.0);
                            into.bytes.fetch_add(bytes as u64, Ordering::Relaxed);
                            into.requests.fetch_add(1, Ordering::Relaxed)
                        }
                        1 => into.cached.fetch_add(1, Ordering::Relaxed),
                        _ => into.failed.fetch_add(1, Ordering::Relaxed),
                    };
                    Ok(())
                }));
                let mut token = 0;
                if let Ok(ear) = unsafe { web.GetDevToolsProtocolEventReceiver(&HSTRING::from(event)) } {
                    if unsafe { ear.add_DevToolsProtocolEventReceived(&handler, &mut token) }.is_ok() {
                        ears.push((ear, token));
                    }
                }
            }
            self.devtools("Network.enable");
            *self.ears.borrow_mut() = ears;
        }

        pub fn deafen(&self) {
            for (ear, token) in self.ears.borrow_mut().drain(..) {
                let _ = unsafe { ear.remove_DevToolsProtocolEventReceived(token) };
            }
            self.devtools("Network.disable");
        }

        fn devtools(&self, method: &str) {
            let done = CallDevToolsProtocolMethodCompletedHandler::create(Box::new(|_, _| Ok(())));
            if let Ok(web) = unsafe { self.controller.CoreWebView2() } {
                let _ = unsafe { web.CallDevToolsProtocolMethod(&HSTRING::from(method), &HSTRING::from("{}"), &done) };
            }
        }
    }

    /// The site whose page a process draws. Only its name is kept.
    fn owner(process: &ICoreWebView2ProcessExtendedInfo) -> Option<String> {
        unsafe {
            let frames = process.AssociatedFrameInfos().ok()?.GetIterator().ok()?;
            let mut names: Vec<String> = vec![];
            let mut more = BOOL::default();
            frames.HasCurrent(&mut more).ok()?;
            while more.as_bool() && names.len() < 12 {
                let frame = frames.GetCurrent().ok()?;
                if let Some(host) = tauri::Url::parse(&text(|t| frame.Source(t))).ok().and_then(|u| u.host_str().map(str::to_owned)) {
                    if !names.contains(&host) {
                        names.push(host);
                    }
                }
                frames.MoveNext(&mut more).ok()?;
            }
            // Our own page first, then the service, whatever else it embeds.
            let known = ["tauri.localhost", "music.youtube.com", "tidal.com", "listen.tidal.com", "www.deezer.com", "open.spotify.com", "music.apple.com"];
            known.iter().find(|k| names.iter().any(|n| n == *k)).map(|k| (*k).to_owned()).or_else(|| names.into_iter().next())
        }
    }
}

/// Written and type-checked, never run: we have no Mac to try it on.
#[cfg(target_os = "macos")]
mod view {
    use super::{Arc, HashMap, Spot, Traffic};
    use objc2::rc::Retained;
    use objc2_app_kit::{NSAutoresizingMaskOptions, NSView};
    use objc2_foundation::{NSPoint, NSRect, NSSize};

    pub struct View {
        web: Retained<NSView>,
        home: Option<Retained<NSView>>,
    }

    impl View {
        pub fn new(w: &tauri::webview::PlatformWebview) -> Self {
            // The view is a WKWebView, which is an NSView.
            let web = unsafe { Retained::retain(w.inner().cast::<NSView>()) }.expect("a window has a view");
            let home = unsafe { web.superview() };
            Self { web, home }
        }

        fn put(&self, parent: &NSView, frame: NSRect, fill: bool) {
            self.web.setAutoresizingMask(if fill {
                NSAutoresizingMaskOptions::ViewWidthSizable | NSAutoresizingMaskOptions::ViewHeightSizable
            } else {
                NSAutoresizingMaskOptions::ViewNotSizable
            });
            if unsafe { self.web.superview() }.as_deref() != Some(parent) {
                parent.addSubview(&self.web);
            }
            self.web.setFrame(frame);
        }

        pub fn lay_over(&self, main: &View, spot: Spot, _scale: f64) {
            let Some(parent) = &main.home else { return };
            let y = if parent.isFlipped() { spot.y } else { parent.bounds().size.height - spot.y - spot.height };
            self.put(parent, NSRect::new(NSPoint::new(spot.x, y), NSSize::new(spot.width, spot.height)), false);
        }

        pub fn go_home(&self) {
            if let Some(home) = &self.home {
                self.put(home, home.bounds(), true);
            }
        }

        pub fn sleep(&self, done: Box<dyn FnOnce(bool)>) {
            done(false);
        }

        pub fn wake(&self) {}
        pub fn ease(&self, _on: bool) {}

        pub fn processes(&self, _done: Box<dyn FnOnce(HashMap<u32, String>)>) {}
        pub fn listen(&self, _into: Arc<Traffic>) {}
        pub fn deafen(&self) {}
    }
}
