use crate::db::connection::DbState;
use crate::models::{CreateSessionInput, Session, UpdateSessionInput};
use chrono::Utc;
use tauri::State;

#[tauri::command]
pub fn session_create(db: State<DbState>, input: CreateSessionInput) -> Result<Session, String> {
    if input.title.trim().is_empty() {
        return Err("会话标题不能为空".to_string());
    }
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let id = uuid::Uuid::new_v4().to_string();
    let session = Session {
        id: id.clone(),
        title: input.title,
        project_path: input.project_path,
        color: input.color,
        is_favorite: false,
        cli_args: input.cli_args,
        shell: input.shell,
        pty_id: None,
        terminal_buffer: None,
        created_at: now.clone(),
        updated_at: now,
    };
    conn.execute(
        "INSERT INTO sessions (id, title, project_path, color, is_favorite, cli_args, shell, pty_id, terminal_buffer, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
        rusqlite::params![
            session.id, session.title, session.project_path, session.color,
            session.is_favorite as i32, session.cli_args, session.shell,
            session.pty_id, session.terminal_buffer, session.created_at, session.updated_at
        ],
    ).map_err(|e| e.to_string())?;
    Ok(session)
}

#[tauri::command]
pub fn session_list(db: State<DbState>) -> Result<Vec<Session>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare(
        "SELECT id, title, project_path, color, is_favorite, cli_args, shell, pty_id, terminal_buffer, created_at, updated_at
         FROM sessions ORDER BY is_favorite DESC, updated_at DESC"
    ).map_err(|e| e.to_string())?;
    let sessions: Vec<Session> = stmt.query_map([], |row| {
        Ok(Session {
            id: row.get(0)?, title: row.get(1)?, project_path: row.get(2)?,
            color: row.get(3)?, is_favorite: row.get::<_, i32>(4)? != 0,
            cli_args: row.get(5)?, shell: row.get(6)?, pty_id: row.get(7)?,
            terminal_buffer: row.get(8)?,
            created_at: row.get(9)?, updated_at: row.get(10)?,
        })
    }).map_err(|e| e.to_string())?
    .collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;
    Ok(sessions)
}

#[tauri::command]
pub fn session_update(db: State<DbState>, id: String, input: UpdateSessionInput) -> Result<Session, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let mut sets = vec!["updated_at = ?1".to_string()];
    let mut param_idx = 2;
    let mut params: Vec<Box<dyn rusqlite::types::ToSql>> = vec![Box::new(now.clone())];
    if let Some(ref v) = input.title { sets.push(format!("title = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(ref v) = input.color { sets.push(format!("color = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(v) = input.is_favorite { sets.push(format!("is_favorite = ?{}", param_idx)); params.push(Box::new(v as i32)); param_idx += 1; }
    if let Some(ref v) = input.cli_args { sets.push(format!("cli_args = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(ref v) = input.shell { sets.push(format!("shell = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(ref v) = input.pty_id { sets.push(format!("pty_id = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(ref v) = input.terminal_buffer { sets.push(format!("terminal_buffer = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    params.push(Box::new(id.clone()));
    let sql = format!("UPDATE sessions SET {} WHERE id = ?{}", sets.join(", "), param_idx);
    conn.execute(&sql, rusqlite::params_from_iter(params.iter().map(|p| p.as_ref()))).map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare(
        "SELECT id, title, project_path, color, is_favorite, cli_args, shell, pty_id, terminal_buffer, created_at, updated_at FROM sessions WHERE id = ?1"
    ).map_err(|e| e.to_string())?;
    stmt.query_row(rusqlite::params![id], |row| {
        Ok(Session {
            id: row.get(0)?, title: row.get(1)?, project_path: row.get(2)?,
            color: row.get(3)?, is_favorite: row.get::<_, i32>(4)? != 0,
            cli_args: row.get(5)?, shell: row.get(6)?, pty_id: row.get(7)?,
            terminal_buffer: row.get(8)?,
            created_at: row.get(9)?, updated_at: row.get(10)?,
        })
    }).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn session_delete(db: State<DbState>, id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let affected = conn.execute("DELETE FROM sessions WHERE id = ?1", rusqlite::params![id]).map_err(|e| e.to_string())?;
    if affected == 0 { return Err("会话不存在".to_string()); }
    Ok(())
}
