mod png_metadata;
use png_metadata::{parse_png_metadata, ComfyMetadata};
use std::fs::File;
#[tauri::command]
fn extract_comfy_metadata_from_path(path: String) -> Result<ComfyMetadata, String> {
    let file = File::open(&path).map_err(|error| format!("Unable to open image: {error}"))?;
    parse_png_metadata(file).map_err(|error| error.to_string())
}
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![extract_comfy_metadata_from_path])
        .run(tauri::generate_context!())
        .expect("error while running ComfyGallery");
}
