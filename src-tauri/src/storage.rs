//! Settings and reports on disk. A failed write is reported and never stops the music.

use std::{fs, io, path::{Path, PathBuf}};
use taorus_core::{ProviderId, Settings};
use tauri::{AppHandle, Manager};

fn path(app: &AppHandle) -> io::Result<PathBuf> {
    let dir = app.path().app_config_dir().map_err(io::Error::other)?;
    fs::create_dir_all(&dir)?;
    Ok(dir.join("settings.json"))
}

pub fn load_settings(app: &AppHandle) -> Settings {
    path(app).map(|p| load(&p)).unwrap_or_default()
}

/// Reads the file. A good one is copied beside it, and a damaged one too, so that nothing of it is lost for good.
/// If it cannot be read at all, the last good copy is used.
fn load(path: &Path) -> Settings {
    let bytes = match fs::read(path) {
        Ok(b) => b,
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Settings::default(),
        Err(e) => {
            eprintln!("TAORUS could not read its settings: {e}");
            return Settings::default();
        }
    };
    let good = path.with_file_name("settings.backup.json");
    let text = String::from_utf8_lossy(&bytes);
    let (settings, whole) = Settings::read(&text);
    let copied = fs::write(if whole { good.clone() } else { path.with_file_name("settings.damaged.json") }, &bytes);
    if let Err(e) = copied {
        eprintln!("TAORUS could not copy its settings: {e}");
    }
    if serde_json::from_str::<serde_json::Map<String, serde_json::Value>>(&text).is_ok() {
        return settings;
    }
    fs::read_to_string(good).map(|t| Settings::from_json(&t)).unwrap_or_default()
}

pub fn save_settings(app: &AppHandle, settings: &Settings) {
    if let Err(e) = path(app).and_then(|p| save(&p, settings)) {
        eprintln!("TAORUS could not save settings: {e}");
    }
}

fn save(path: &Path, settings: &Settings) -> io::Result<()> {
    // Write beside the file, then swap, so a crash cannot leave half a file.
    let temp = path.with_extension("json.tmp");
    fs::write(&temp, serde_json::to_vec_pretty(settings)?)?;
    fs::rename(temp, path)
}

/// One report per provider, so an old one never piles up.
pub fn save_report(app: &AppHandle, id: ProviderId, text: &str) -> io::Result<String> {
    let path = path(app)?.with_file_name(format!("check-{}.txt", id.as_str()));
    fs::write(&path, text)?;
    Ok(path.display().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_damaged_file_is_kept_and_the_last_good_one_is_used() {
        let dir = std::env::temp_dir().join(format!("taorus-settings-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let file = dir.join("settings.json");
        assert_eq!(load(&file), Settings::default());
        let mine = Settings { reduce_motion: true, accepted_notice: true, ..Settings::default() };
        save(&file, &mine).unwrap();
        assert_eq!(load(&file), mine);
        // Half a file.
        fs::write(&file, r#"{"acceptedNotice":true,"red"#).unwrap();
        assert_eq!(load(&file), mine);
        assert!(fs::read_to_string(dir.join("settings.damaged.json")).unwrap().ends_with("red"));
        // One odd value costs only itself, and the good copy is not touched.
        fs::write(&file, r#"{"acceptedNotice":true,"volume":"loud"}"#).unwrap();
        assert!(load(&file).accepted_notice && !load(&file).reduce_motion);
        assert_eq!(Settings::from_json(&fs::read_to_string(dir.join("settings.backup.json")).unwrap()), mine);
        fs::remove_dir_all(dir).unwrap();
    }
}
