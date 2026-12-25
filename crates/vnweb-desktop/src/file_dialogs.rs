use std::path::Path;
use std::process::{Command, Stdio};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

use tauri::ipc::{InvokeBody, Request};
use tauri::WebviewWindow;
use tauri_plugin_dialog::DialogExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[tauri::command]
pub async fn save_export(
    window: WebviewWindow,
    request: Request<'_>,
) -> Result<Option<String>, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("无效的导出文件数据".into());
    };
    let bytes = bytes.clone();
    let file_name = request
        .headers()
        .get("x-vnweb-file-name")
        .and_then(|value| value.to_str().ok())
        .and_then(|name| {
            percent_encoding::percent_decode_str(name)
                .decode_utf8()
                .ok()
        })
        .filter(|name| {
            !name
                .chars()
                .any(|c| c.is_control() || r#"\/:*?"<>|"#.contains(c))
        })
        .ok_or("无效的导出文件名")?
        .into_owned();
    let extension = file_name
        .rsplit_once('.')
        .map(|(_, ext)| ext.to_ascii_lowercase())
        .unwrap_or_default();
    let (filter, extension) = match extension.as_str() {
        "xlsx" => ("Excel 工作簿", "xlsx"),
        "json" => ("JSON 攻略", "json"),
        "zip" => ("ZIP 压缩文件", "zip"),
        "png" => ("PNG 图像", "png"),
        "mp3" => ("MP3 音频", "mp3"),
        "flac" => ("FLAC 音频", "flac"),
        "wav" => ("WAV 音频", "wav"),
        "ogg" => ("OGG 音频", "ogg"),
        "m4a" => ("M4A 音频", "m4a"),
        "aac" => ("AAC 音频", "aac"),
        "opus" => ("Opus 音频", "opus"),
        _ => return Err("不支持的导出文件类型".into()),
    };

    tauri::async_runtime::spawn_blocking(move || {
        let destination = window
            .dialog()
            .file()
            .set_parent(&window)
            .set_title("保存导出文件")
            .set_file_name(file_name)
            .add_filter(filter, &[extension])
            .blocking_save_file();
        let Some(destination) = destination else {
            return Ok(None);
        };
        let path = destination.into_path().map_err(|error| error.to_string())?;
        std::fs::write(&path, bytes).map_err(|error| error.to_string())?;
        Ok(Some(path.to_string_lossy().into_owned()))
    })
    .await
    .map_err(|error| error.to_string())?
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GamePathKind {
    Executable,
    SaveDirectory,
}

#[tauri::command]
pub async fn pick_game_path(
    window: WebviewWindow,
    kind: GamePathKind,
) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let dialog = window.dialog().file().set_parent(&window);
        let selected = match kind {
            GamePathKind::Executable => dialog
                .set_title("选择游戏可执行文件")
                .add_filter("可执行文件", &["exe"])
                .add_filter("所有文件", &["*"])
                .blocking_pick_file(),
            GamePathKind::SaveDirectory => {
                dialog.set_title("选择游戏存档目录").blocking_pick_folder()
            }
        };
        selected
            .map(|file| {
                file.into_path()
                    .map(|path| path.to_string_lossy().into_owned())
            })
            .transpose()
            .map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn open_exported_file(path: String) -> Result<(), String> {
    let trimmed = path.trim().to_string();
    if trimmed.is_empty() {
        return Err("无效的文件路径".into());
    }

    let file_path = Path::new(&trimmed);
    if !file_path.is_file() {
        return Err("导出的图片文件不存在".into());
    }

    let ext = file_path
        .extension()
        .and_then(|value| value.to_str())
        .map(|value| value.to_ascii_lowercase());
    if !matches!(ext.as_deref(), Some("png" | "jpg" | "jpeg" | "webp")) {
        return Err("不支持打开该文件类型".into());
    }

    #[cfg(windows)]
    {
        Command::new("explorer.exe")
            .arg(&trimmed)
            .creation_flags(CREATE_NO_WINDOW)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|error| format!("打开图片失败: {error}"))?;
        Ok(())
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&trimmed)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|error| format!("打开图片失败: {error}"))?;
        Ok(())
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(&trimmed)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|error| format!("打开图片失败: {error}"))?;
        Ok(())
    }
}
