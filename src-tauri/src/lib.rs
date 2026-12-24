use tauri_plugin_dialog::DialogExt;

#[tauri::command]
async fn export_metadata_json(
    app: tauri::AppHandle,
    file_name: String,
    content: String,
) -> Result<bool, String> {
    if content.len() > 16 * 1024 * 1024 {
        return Err("Metadata export exceeds the 16 MiB safety limit.".to_string());
    }

    let Some(file_path) = app
        .dialog()
        .file()
        .add_filter("JSON", &["json"])
        .set_file_name(&file_name)
        .blocking_save_file()
    else {
        return Ok(false);
    };

    let path = file_path
        .into_path()
        .map_err(|error| format!("Invalid export path: {error}"))?;
    std::fs::write(path, content.as_bytes())
        .map_err(|error| format!("Could not write metadata JSON: {error}"))?;

    Ok(true)
}

#[tauri::command]
fn shutdown_app(app: tauri::AppHandle) {
    // Use Tauri's normal exit path so its shutdown lifecycle can complete.
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![shutdown_app, export_metadata_json])
        .run(tauri::generate_context!())
        .expect("error while running ComfyGallery");
}
