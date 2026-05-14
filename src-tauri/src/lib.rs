mod commands;
mod db;
mod models;
mod tray;

use db::connection::DbState;
use db::migrations;
use tauri::Manager;

/// 检查是否有自定义数据目录设置
fn resolve_data_dir(app_data_dir: &std::path::Path) -> std::path::PathBuf {
    // 先用默认路径打开数据库，读取 custom_data_dir 设置
    let db_path = app_data_dir.join("codepilot.db");
    if db_path.exists() {
        if let Ok(conn) = rusqlite::Connection::open(&db_path) {
            if let Ok(custom_dir) = conn.query_row(
                "SELECT value FROM settings WHERE key = 'custom_data_dir'",
                [],
                |row| row.get::<_, String>(0),
            ) {
                let custom_path = std::path::PathBuf::from(&custom_dir);
                if custom_path.exists() && custom_path.join("codepilot.db").exists() {
                    return custom_path;
                }
            }
        }
    }
    app_data_dir.to_path_buf()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_pty::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .setup(|app| {
            // 解析实际数据目录（可能已迁移到自定义路径）
            let app_data_dir = app.path().app_data_dir()
                .map_err(|e| format!("无法解析数据目录: {}", e))?;
            let data_dir = resolve_data_dir(&app_data_dir);

            // 初始化 SQLite
            let db_state = DbState::new(data_dir)
                .map_err(|e| format!("数据库初始化失败: {}", e))?;

            // Run migrations
            {
                let conn = db_state.conn.lock()
                    .map_err(|e| format!("无法获取数据库锁: {}", e))?;
                migrations::run_migrations(&conn)
                    .map_err(|e| format!("数据库迁移失败: {}", e))?;
            }

            // Seed default settings
            {
                let conn = db_state.conn.lock()
                    .map_err(|e| format!("无法获取数据库锁: {}", e))?;
                let defaults = [
                    ("theme", "system"),
                    ("close_behavior", "minimize_to_tray"),
                    ("default_shell", ""),
                ];
                for (key, value) in defaults {
                    conn.execute(
                        "INSERT OR IGNORE INTO settings (key, value) VALUES (?1, ?2)",
                        rusqlite::params![key, value],
                    ).map_err(|e| format!("初始化设置失败: {}", e))?;
                }
            }

            // 读取 close_behavior 设置（在 manage 之前，db_state 还可用）
            let close_behavior = {
                let conn = db_state.conn.lock()
                    .map_err(|e| format!("无法获取数据库锁: {}", e))?;
                conn.query_row(
                    "SELECT value FROM settings WHERE key = 'close_behavior'",
                    [],
                    |row| row.get::<_, String>(0),
                ).unwrap_or_else(|_| "minimize_to_tray".to_string())
            };

            app.manage(db_state);

            // Setup system tray
            tray::setup_tray(app)?;

            // Handle window close based on close_behavior setting
            if let Some(window) = app.get_webview_window("main") {
                let win = window.clone();
                window.on_window_event(move |event| {
                    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                        match close_behavior.as_str() {
                            "exit" => {
                                // 直接退出，不阻止关闭
                            }
                            _ => {
                                // 默认或 minimize_to_tray：隐藏到托盘
                                api.prevent_close();
                                let _ = win.hide();
                            }
                        }
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::session::session_create,
            commands::session::session_list,
            commands::session::session_update,
            commands::session::session_delete,
            commands::snippet::snippet_create,
            commands::snippet::snippet_list,
            commands::snippet::snippet_update,
            commands::snippet::snippet_delete,
            commands::config::config_get,
            commands::config::config_set,
            commands::config::config_get_all,
            commands::config::db_get_info,
            commands::config::db_set_custom_dir,
            commands::config::db_open_folder,
        ])
        .run(tauri::generate_context!())
        .expect("应用启动失败");
}
