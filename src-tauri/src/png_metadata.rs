use flate2::read::ZlibDecoder;
use serde::Serialize;
use serde_json::Value;
use std::io::{Read, Seek, SeekFrom};
const PNG_SIGNATURE: [u8; 8] = [0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_METADATA_CHUNK: u32 = 64 * 1024 * 1024;
#[derive(Debug, Default, Serialize)]
pub struct ComfyMetadata {
    #[serde(skip_serializing_if = "Option::is_none")] pub prompt: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")] pub workflow: Option<Value>,
}
fn store_json(metadata: &mut ComfyMetadata, keyword: &str, text: &[u8]) {
    if keyword != "prompt" && keyword != "workflow" { return; }
    let Ok(value) = serde_json::from_slice::<Value>(text) else { return; };
    if keyword == "prompt" { metadata.prompt = Some(value); } else { metadata.workflow = Some(value); }
}
fn decode_text_chunk(kind: &[u8; 4], data: &[u8], metadata: &mut ComfyMetadata) {
    let Some(keyword_end) = data.iter().position(|byte| *byte == 0) else { return; };
    if keyword_end == 0 { return; }
    let keyword = String::from_utf8_lossy(&data[..keyword_end]);
    let payload = &data[keyword_end + 1..];
    if kind == b"tEXt" {
        store_json(metadata, &keyword, payload);
    } else if kind == b"zTXt" && payload.first() == Some(&0) {
        let decoder = ZlibDecoder::new(&payload[1..]);
        let mut decoded = Vec::new();
        if decoder.take(MAX_METADATA_CHUNK as u64).read_to_end(&mut decoded).is_ok() { store_json(metadata, &keyword, &decoded); }
    } else if kind == b"iTXt" && payload.len() >= 2 {
        let compressed = payload[0] == 1;
        let method = payload[1];
        let Some(language_end) = payload[2..].iter().position(|byte| *byte == 0) else { return; };
        let translated_start = 2 + language_end + 1;
        if translated_start > payload.len() { return; }
        let Some(translated_end) = payload[translated_start..].iter().position(|byte| *byte == 0) else { return; };
        let text_start = translated_start + translated_end + 1;
        if text_start > payload.len() { return; }
        let text = &payload[text_start..];
        if !compressed { store_json(metadata, &keyword, text); }
        else if method == 0 {
            let decoder = ZlibDecoder::new(text);
            let mut decoded = Vec::new();
            if decoder.take(MAX_METADATA_CHUNK as u64).read_to_end(&mut decoded).is_ok() { store_json(metadata, &keyword, &decoded); }
        }
    }
}
/// Reads PNG chunks sequentially, retaining only ComfyUI prompt/workflow metadata.
pub fn parse_png_metadata<R: Read + Seek>(mut reader: R) -> std::io::Result<ComfyMetadata> {
    let mut signature = [0u8; 8];
    reader.read_exact(&mut signature)?;
    if signature != PNG_SIGNATURE { return Ok(ComfyMetadata::default()); }
    let mut metadata = ComfyMetadata::default();
    loop {
        let mut length_bytes = [0u8; 4];
        match reader.read_exact(&mut length_bytes) {
            Ok(()) => {},
            Err(error) if error.kind() == std::io::ErrorKind::UnexpectedEof => break,
            Err(error) => return Err(error),
        }
        let length = u32::from_be_bytes(length_bytes);
        let mut kind = [0u8; 4];
        reader.read_exact(&mut kind)?;
        if length > MAX_METADATA_CHUNK { return Err(std::io::Error::new(std::io::ErrorKind::InvalidData, "PNG metadata chunk exceeds the 64 MiB safety limit")); }
        if kind == *b"tEXt" || kind == *b"zTXt" || kind == *b"iTXt" {
            let mut chunk = vec![0u8; length as usize];
            reader.read_exact(&mut chunk)?;
            decode_text_chunk(&kind, &chunk, &mut metadata);
        } else { reader.seek(SeekFrom::Current(length as i64))?; }
        reader.seek(SeekFrom::Current(4))?; // CRC
        if kind == *b"IEND" { break; }
    }
    Ok(metadata)
}
#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;
    fn png_with_chunk(kind: &[u8; 4], data: &[u8]) -> Vec<u8> {
        let mut png = PNG_SIGNATURE.to_vec();
        png.extend_from_slice(&(data.len() as u32).to_be_bytes());
        png.extend_from_slice(kind); png.extend_from_slice(data);
        png.extend_from_slice(&[0; 4]); // CRC is intentionally ignored by this reader.
        png.extend_from_slice(&0u32.to_be_bytes()); png.extend_from_slice(b"IEND"); png.extend_from_slice(&[0; 4]);
        png
    }
    #[test]
    fn reads_comfy_prompt_from_text_chunk() {
        let mut data = b"prompt\0".to_vec(); data.extend_from_slice(br#"{"1":{"class_type":"KSampler"}}"#);
        let parsed = parse_png_metadata(Cursor::new(png_with_chunk(b"tEXt", &data))).unwrap();
        assert!(parsed.prompt.is_some()); assert!(parsed.workflow.is_none());
    }
    #[test]
    fn ignores_non_png_data() {
        let parsed = parse_png_metadata(Cursor::new(b"not a png".to_vec())).unwrap();
        assert!(parsed.prompt.is_none());
    }
}
