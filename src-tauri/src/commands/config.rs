use crate::db::connection::DbState;
use serde::Serialize;
use tauri::State;

#[derive(Serialize)]
pub struct DbInfo {
    pub path: String,
    pub size_bytes: u64,
    pub size_display: String,
}

fn format_size(bytes: u64) -> String {
    const KB: u64 = 1024;
    const MB: u64 = 1024 * KB;
    const GB: u64 = 1024 * MB;
    if bytes >= GB {
        format!("{:.1} GB", bytes as f64 / GB as f64)
    } else if bytes >= MB {
        format!("{:.1} MB", bytes as f64 / MB as f64)
    } else if bytes >= KB {
        format!("{:.1} KB", bytes as f64 / KB as f64)
    } else {
        format!("{} B", bytes)
    }
}

#[tauri::command]
pub fn config_get(db: State<DbState>, key: String) -> Result<Option<String>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT value FROM settings WHERE key = ?1").map_err(|e| e.to_string())?;
    let result = stmt.query_row(rusqlite::params![key], |row| row.get(0)).ok();
    Ok(result)
}

#[tauri::command]
pub fn config_set(db: State<DbState>, key: String, value: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = ?2",
        rusqlite::params![key, value]).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn config_get_all(db: State<DbState>) -> Result<std::collections::HashMap<String, String>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT key, value FROM settings").map_err(|e| e.to_string())?;
    let map: std::collections::HashMap<String, String> = stmt
        .query_map([], |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?)))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?
        .into_iter().collect();
    Ok(map)
}

#[tauri::command]
pub fn db_get_info(db: State<DbState>) -> Result<DbInfo, String> {
    let path = db.get_data_dir()?.to_string_lossy().to_string();
    let size_bytes = db.get_db_size()?;
    Ok(DbInfo {
        path,
        size_bytes,
        size_display: format_size(size_bytes),
    })
}

#[tauri::command]
pub fn db_set_custom_dir(db: State<DbState>, dir: String) -> Result<(), String> {
    let new_dir = std::path::PathBuf::from(&dir);
    // 先写入设置（迁移前的连接可用）
    {
        let conn = db.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO settings (key, value) VALUES ('custom_data_dir', ?1) ON CONFLICT(key) DO UPDATE SET value = ?1",
            rusqlite::params![dir],
        ).map_err(|e| e.to_string())?;
    }
    // 执行迁移
    db.migrate_to(new_dir).map_err(|e| format!("迁移失败: {}", e))?;
    Ok(())
}

#[tauri::command]
pub fn db_open_folder(path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}
