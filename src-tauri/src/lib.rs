#[tauri::command]
fn shutdown_app(app: tauri::AppHandle) {
    // Ask Tauri to perform its normal exit path first.
    app.exit(0);

    // A few Windows WebView2/Tauri shutdown edge cases can leave the host process
    // alive after the window disappears. Use a short-lived fallback so the app's
    // own process cannot linger; shared WebView2 processes are not targeted.
    let _ = std::thread::spawn(|| {
        std::thread::sleep(std::time::Duration::from_millis(750));
        std::process::exit(0);
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![shutdown_app])
        .run(tauri::generate_context!())
        .expect("error while running ComfyGallery");
}
