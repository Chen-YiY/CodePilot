use crate::db::connection::DbState;
use crate::models::{CreateSnippetInput, Snippet, UpdateSnippetInput};
use chrono::Utc;
use tauri::State;

#[tauri::command]
pub fn snippet_create(db: State<DbState>, input: CreateSnippetInput) -> Result<Snippet, String> {
    if input.title.trim().is_empty() {
        return Err("片段标题不能为空".to_string());
    }
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let id = uuid::Uuid::new_v4().to_string();
    let snippet = Snippet { id: id.clone(), title: input.title, content: input.content, category: input.category, created_at: now.clone(), updated_at: now };
    conn.execute("INSERT INTO snippets (id, title, content, category, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        rusqlite::params![snippet.id, snippet.title, snippet.content, snippet.category, snippet.created_at, snippet.updated_at],
    ).map_err(|e| e.to_string())?;
    Ok(snippet)
}

#[tauri::command]
pub fn snippet_list(db: State<DbState>) -> Result<Vec<Snippet>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT id, title, content, category, created_at, updated_at FROM snippets ORDER BY updated_at DESC").map_err(|e| e.to_string())?;
    let snippets: Vec<Snippet> = stmt.query_map([], |row| {
        Ok(Snippet { id: row.get(0)?, title: row.get(1)?, content: row.get(2)?, category: row.get(3)?, created_at: row.get(4)?, updated_at: row.get(5)? })
    }).map_err(|e| e.to_string())?
    .collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;
    Ok(snippets)
}

#[tauri::command]
pub fn snippet_update(db: State<DbState>, id: String, input: UpdateSnippetInput) -> Result<Snippet, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let mut sets = vec!["updated_at = ?1".to_string()];
    let mut param_idx = 2;
    let mut params: Vec<Box<dyn rusqlite::types::ToSql>> = vec![Box::new(now.clone())];
    if let Some(ref v) = input.title { sets.push(format!("title = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(ref v) = input.content { sets.push(format!("content = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(ref v) = input.category { sets.push(format!("category = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    params.push(Box::new(id.clone()));
    let sql = format!("UPDATE snippets SET {} WHERE id = ?{}", sets.join(", "), param_idx);
    conn.execute(&sql, rusqlite::params_from_iter(params.iter().map(|p| p.as_ref()))).map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT id, title, content, category, created_at, updated_at FROM snippets WHERE id = ?1").map_err(|e| e.to_string())?;
    stmt.query_row(rusqlite::params![id], |row| {
        Ok(Snippet { id: row.get(0)?, title: row.get(1)?, content: row.get(2)?, category: row.get(3)?, created_at: row.get(4)?, updated_at: row.get(5)? })
    }).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn snippet_delete(db: State<DbState>, id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let affected = conn.execute("DELETE FROM snippets WHERE id = ?1", rusqlite::params![id]).map_err(|e| e.to_string())?;
    if affected == 0 { return Err("片段不存在".to_string()); }
    Ok(())
}
