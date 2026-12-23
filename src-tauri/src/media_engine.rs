use serde::Serialize;
use std::{
    env,
    ffi::OsStr,
    path::{Path, PathBuf},
    process::{Command, Stdio},
    thread,
    time::{Duration, Instant},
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

    // Only mark a tool available when it responds successfully. The bounded direct
    // invocation prevents a broken executable on PATH from hanging application startup.
    let version = query_version(&executable);

    ToolStatus {
        available: version.is_some(),
        executable: Some(executable.to_string_lossy().into_owned()),
        version,
    }
}

const VERSION_PROBE_TIMEOUT: Duration = Duration::from_secs(2);

fn query_version(executable: &Path) -> Option<String> {
    let mut child = Command::new(executable)
        .arg("-version")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .ok()?;

    let started = Instant::now();
    loop {
        match child.try_wait() {
            Ok(Some(status)) => {
                let output = child.wait_with_output().ok()?;
                if !status.success() {
                    return None;
                }
                let stdout = String::from_utf8_lossy(&output.stdout);
                let stderr = String::from_utf8_lossy(&output.stderr);
                return first_non_empty_line(&format!("{stdout}\\n{stderr}"));
            }
            Ok(None) if started.elapsed() < VERSION_PROBE_TIMEOUT => {
                thread::sleep(Duration::from_millis(25));
            }
            Ok(None) | Err(_) => {
                let _ = child.kill();
                let _ = child.wait();
                return None;
            }
        }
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
    fn version_probe_rejects_a_missing_executable() {
        assert_eq!(
            query_version(Path::new("definitely-not-a-real-ffmpeg-binary")),
            None
        );
    }

    #[test]
    fn missing_tools_are_reported_as_unavailable() {
        let status = ToolStatus::default();
        assert!(!status.available);
        assert!(status.executable.is_none());
        assert!(status.version.is_none());
    }
}
