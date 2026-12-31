fn main() {
    // Naming the commands here makes each one need an explicit permission,
    // so the hidden pages can only ever call `bridge_message`.
    let commands = &["get_state", "request", "select_provider", "show_player", "reload_player", "change_settings", "save_report", "place_video", "fullscreen", "cover", "facts", "forget_facts", "research", "research_ready", "research_key", "photos", "photograph", "open_page", "measure_start", "measure_note", "measure_stop", "measure_save", "bridge_message"];
    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(commands)),
    )
    .expect("tauri build");
    println!("cargo:rerun-if-changed=../bridge/dist");
}
