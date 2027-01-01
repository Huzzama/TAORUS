//! Tells the Linux web view how much memory a page should use.
//!
//! WebKitGTK gives nothing back before the whole computer runs short. It can do
//! so earlier, for each process, but only if that is said at the very moment its
//! context is made, and Tauri makes the context without saying it. So the value
//! is added there, in the one place that every context passes.

use gtk::glib::{ffi::gpointer, gobject_ffi as gobject, translate::IntoGlib, types::StaticType};
use std::{ffi::CStr, sync::OnceLock};
use webkit2gtk::ffi as webkit;

type Set = unsafe extern "C" fn(*mut gobject::GObject, std::ffi::c_uint, *mut gobject::GValue, *mut gobject::GParamSpec);
static BEFORE: OnceLock<Set> = OnceLock::new();

unsafe extern "C" fn set(object: *mut gobject::GObject, id: std::ffi::c_uint, value: *mut gobject::GValue, spec: *mut gobject::GParamSpec) {
    let Some(before) = BEFORE.get() else { return };
    if CStr::from_ptr((*spec).name).to_bytes() != b"memory-pressure-settings" || !gobject::g_value_get_boxed(value).is_null() {
        return before(object, id, value, spec);
    }
    let settings = limits();
    let mut ours: gobject::GValue = std::mem::zeroed();
    gobject::g_value_init(&mut ours, webkit::webkit_memory_pressure_settings_get_type());
    gobject::g_value_take_boxed(&mut ours, settings as gpointer);
    before(object, id, &mut ours, spec);
    gobject::g_value_unset(&mut ours);
}

/// In MB for each process, and how often to look, in seconds. From a third of it on a page lets go of what it
/// does not show, from a half of it on also of what it could make again. None is ever closed for it.
const LIMIT: u32 = 400;
const LOOK: f64 = 5.0;

unsafe fn limits() -> *mut webkit::WebKitMemoryPressureSettings {
    let s = webkit::webkit_memory_pressure_settings_new();
    webkit::webkit_memory_pressure_settings_set_memory_limit(s, LIMIT);
    webkit::webkit_memory_pressure_settings_set_conservative_threshold(s, 0.33);
    webkit::webkit_memory_pressure_settings_set_strict_threshold(s, 0.5);
    webkit::webkit_memory_pressure_settings_set_kill_threshold(s, 0.0);
    webkit::webkit_memory_pressure_settings_set_poll_interval(s, LOOK);
    s
}

/// To be called before the first window is made.
pub fn begin() {
    // Painted through the graphics driver, every cover lies in memory twice, and the driver keeps hundreds of MB
    // of them for itself. So pages are painted on the processor's cores, beside the page, and the graphics card
    // still puts the painted layers together, moves them, and draws 3D and film. Whoever set it keeps their choice.
    const PAINT: &str = "WEBKIT_SKIA_ENABLE_CPU_RENDERING";
    if std::env::var_os(PAINT).is_none() {
        std::env::set_var(PAINT, "1");
    }
    unsafe {
        let class = gobject::g_type_class_ref(webkit2gtk::WebContext::static_type().into_glib()) as *mut gobject::GObjectClass;
        if let Some(before) = (!class.is_null()).then(|| (*class).set_property).flatten() {
            if BEFORE.set(before).is_ok() {
                (*class).set_property = Some(set);
            }
        }
    }
}
