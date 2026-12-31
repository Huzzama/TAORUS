fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(
            tauri_build::AppManifest::new().commands(&["report", "command", "show_player", "save_log"]),
        ),
    )
    .expect("build");
}
