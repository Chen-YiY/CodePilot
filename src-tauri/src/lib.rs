mod commands;
mod db;
mod models;
mod tray;

use db::connection::DbState;
use db::migrations;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_pty::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            // Initialize SQLite
            let app_data_dir = app.path().app_data_dir().expect("failed to resolve app data dir");
            let db_state = DbState::new(app_data_dir).expect("failed to initialize database");

            // Run migrations
            {
                let conn = db_state.conn.lock().expect("failed to lock db connection");
                migrations::run_migrations(&conn).expect("failed to run migrations");
            }

            // Seed default settings
            {
                let conn = db_state.conn.lock().expect("failed to lock db connection");
                let defaults = [
                    ("theme", "system"),
                    ("close_behavior", "minimize_to_tray"),
                    ("default_shell", ""),
                ];
                for (key, value) in defaults {
                    conn.execute(
                        "INSERT OR IGNORE INTO settings (key, value) VALUES (?1, ?2)",
                        rusqlite::params![key, value],
                    ).expect("failed to seed settings");
                }
            }

            app.manage(db_state);

            // Setup system tray
            tray::setup_tray(app)?;

            // Handle window close: minimize to tray instead of quitting
            if let Some(window) = app.get_webview_window("main") {
                let win = window.clone();
                window.on_window_event(move |event| {
                    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = win.hide();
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
