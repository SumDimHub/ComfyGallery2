#[tauri::command]
fn shutdown_app(app: tauri::AppHandle) {
    // Use Tauri's normal exit path so its shutdown lifecycle can complete.
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![shutdown_app])
        .run(tauri::generate_context!())
        .expect("error while running ComfyGallery");
}
