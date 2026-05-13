use rusqlite::Connection;

pub fn run_migrations(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS sessions (
            id           TEXT PRIMARY KEY,
            title        TEXT NOT NULL,
            project_path TEXT,
            color        TEXT,
            is_favorite  INTEGER DEFAULT 0,
            cli_args     TEXT,
            shell        TEXT,
            pty_id       TEXT,
            created_at   TEXT NOT NULL,
            updated_at   TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS snippets (
            id         TEXT PRIMARY KEY,
            title      TEXT NOT NULL,
            content    TEXT NOT NULL,
            category   TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS settings (
            key   TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_sessions_project ON sessions(project_path);
        CREATE INDEX IF NOT EXISTS idx_sessions_favorite ON sessions(is_favorite);
        CREATE INDEX IF NOT EXISTS idx_snippets_category ON snippets(category);
        "
    )?;

    // 迁移：为 sessions 表新增 terminal_buffer 列
    let has_buffer: bool = conn.prepare("SELECT terminal_buffer FROM sessions LIMIT 0")
        .is_ok();
    if !has_buffer {
        conn.execute_batch("ALTER TABLE sessions ADD COLUMN terminal_buffer TEXT;")?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_migrations_run_without_error() {
        let conn = Connection::open_in_memory().unwrap();
        assert!(run_migrations(&conn).is_ok());

        let mut stmt = conn.prepare("SELECT name FROM sqlite_master WHERE type='table'").unwrap();
        let tables: Vec<String> = stmt.query_map([], |row| row.get(0)).unwrap()
            .filter_map(|r| r.ok()).collect();
        assert!(tables.contains(&"sessions".to_string()));
        assert!(tables.contains(&"snippets".to_string()));
        assert!(tables.contains(&"settings".to_string()));
    }
}
