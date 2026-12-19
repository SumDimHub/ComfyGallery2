mod media_engine;

#[tauri::command]
fn get_media_engine_status() -> media_engine::MediaEngineStatus {
    media_engine::detect_tools()
}

#[tauri::command]
fn shutdown_app(app: tauri::AppHandle) {
    // Use Tauri's normal exit path so its shutdown lifecycle can complete.
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            shutdown_app,
            get_media_engine_status
        ])
        .run(tauri::generate_context!())
        .expect("error while running ComfyGallery");
}
