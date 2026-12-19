use serde::Serialize;
use std::{
    env,
    ffi::OsStr,
    path::{Path, PathBuf},
    process::Command,
};

#[derive(Debug, Default, Serialize)]
pub struct ToolStatus {
    pub available: bool,
    pub executable: Option<String>,
    pub version: Option<String>,
}

#[derive(Debug, Default, Serialize)]
pub struct MediaEngineStatus {
    pub ffmpeg: ToolStatus,
    pub ffprobe: ToolStatus,
}

/// Detects optional FFmpeg tools without installing, downloading, or modifying anything.
pub fn detect_tools() -> MediaEngineStatus {
    MediaEngineStatus {
        ffmpeg: inspect_tool("ffmpeg"),
        ffprobe: inspect_tool("ffprobe"),
    }
}

fn inspect_tool(name: &str) -> ToolStatus {
    let Some(executable) = env::var_os("PATH")
        .as_deref()
        .and_then(|path| find_executable_in(path, name))
    else {
        return ToolStatus::default();
    };

    // Invoke the discovered executable directly; no shell or interpolated command string.
    let version = Command::new(&executable)
        .arg("-version")
        .output()
        .ok()
        .and_then(|output| {
            let stdout = String::from_utf8_lossy(&output.stdout);
            let stderr = String::from_utf8_lossy(&output.stderr);
            first_non_empty_line(&format!("{stdout}\n{stderr}"))
        });

    ToolStatus {
        available: true,
        executable: Some(executable.to_string_lossy().into_owned()),
        version,
    }
}

fn find_executable_in(path_value: &OsStr, name: &str) -> Option<PathBuf> {
    env::split_paths(path_value)
        .flat_map(|directory| executable_candidates(&directory, name))
        .find(|candidate| candidate.is_file())
}

fn executable_candidates(directory: &Path, name: &str) -> Vec<PathBuf> {
    #[cfg(windows)]
    let names = vec![format!("{name}.exe")];

    #[cfg(not(windows))]
    let names = vec![name.to_owned()];

    names.into_iter().map(|file| directory.join(file)).collect()
}

fn first_non_empty_line(output: &str) -> Option<String> {
    output
        .lines()
        .map(str::trim)
        .find(|line| !line.is_empty())
        .map(str::to_owned)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extracts_the_first_non_empty_version_line() {
        assert_eq!(
            first_non_empty_line("\n  ffmpeg version 7.1.1  \nconfiguration: ..."),
            Some("ffmpeg version 7.1.1".to_owned())
        );
    }

    #[test]
    fn empty_version_output_has_no_version() {
        assert_eq!(first_non_empty_line("  \n\t\n"), None);
    }

    #[test]
    fn executable_candidates_use_platform_binary_names() {
        let directory = Path::new("tools");
        let candidates = executable_candidates(directory, "ffmpeg");
        #[cfg(windows)]
        assert_eq!(candidates, vec![directory.join("ffmpeg.exe")]);
        #[cfg(not(windows))]
        assert_eq!(candidates, vec![directory.join("ffmpeg")]);
    }

    #[test]
    fn missing_tools_are_reported_as_unavailable() {
        let status = ToolStatus::default();
        assert!(!status.available);
        assert!(status.executable.is_none());
        assert!(status.version.is_none());
    }
}
