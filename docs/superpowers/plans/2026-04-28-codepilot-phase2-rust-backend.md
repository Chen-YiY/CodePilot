# CodePilot Phase 2: Rust Backend — Data Layer + PTY

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement Rust backend — SQLite schema/migrations, data models, CRUD commands for sessions/snippets/settings, and PTY integration via tauri-plugin-pty.

**Design Spec:** `docs/superpowers/specs/2026-04-27-codepilot-design.md` sections 3-4, 6

---

### Task 7: SQLite Connection & Schema Migrations

**Files:**
- Create: `src-tauri/src/db/mod.rs`
- Create: `src-tauri/src/db/connection.rs`
- Create: `src-tauri/src/db/migrations.rs`

- [ ] **Step 1: Write the database connection module**

Write `src-tauri/src/db/connection.rs`:
```rust
use rusqlite::{Connection, Result};
use std::path::PathBuf;
use std::sync::Mutex;

pub struct DbState {
    pub conn: Mutex<Connection>,
}

impl DbState {
    pub fn new(app_data_dir: PathBuf) -> Result<Self> {
        std::fs::create_dir_all(&app_data_dir)?;
        let db_path = app_data_dir.join("codepilot.db");
        let conn = Connection::open(&db_path)?;
        conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;
        Ok(Self {
            conn: Mutex::new(conn),
        })
    }
}
```

- [ ] **Step 2: Write the migrations module**

Write `src-tauri/src/db/migrations.rs`:
```rust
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
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite::Connection;

    #[test]
    fn test_migrations_run_without_error() {
        let conn = Connection::open_in_memory().unwrap();
        assert!(run_migrations(&conn).is_ok());

        // Verify tables exist
        let mut stmt = conn.prepare("SELECT name FROM sqlite_master WHERE type='table'").unwrap();
        let tables: Vec<String> = stmt.query_map([], |row| row.get(0)).unwrap()
            .filter_map(|r| r.ok()).collect();
        assert!(tables.contains(&"sessions".to_string()));
        assert!(tables.contains(&"snippets".to_string()));
        assert!(tables.contains(&"settings".to_string()));
    }
}
```

- [ ] **Step 3: Run the migration test**

Run:
```bash
cd D:/Code/AICoder/src-tauri
cargo test test_migrations_run_without_error -- --nocapture
```

Expected: PASS

- [ ] **Step 4: Update db/mod.rs**

Write `src-tauri/src/db/mod.rs`:
```rust
pub mod connection;
pub mod migrations;
```

- [ ] **Step 5: Commit**

```bash
git add src-tauri/src/db/
git commit -m "feat: add SQLite connection manager and schema migrations"
```

---

### Task 8: Data Models

**Files:**
- Create: `src-tauri/src/models/session.rs`
- Create: `src-tauri/src/models/snippet.rs`
- Update: `src-tauri/src/models/mod.rs`

- [ ] **Step 1: Write Session model**

Write `src-tauri/src/models/session.rs`:
```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Session {
    pub id: String,
    pub title: String,
    pub project_path: Option<String>,
    pub color: Option<String>,
    pub is_favorite: bool,
    pub cli_args: Option<String>,
    pub shell: Option<String>,
    pub pty_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateSessionInput {
    pub title: String,
    pub project_path: Option<String>,
    pub color: Option<String>,
    pub cli_args: Option<String>,
    pub shell: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct UpdateSessionInput {
    pub title: Option<String>,
    pub color: Option<String>,
    pub is_favorite: Option<bool>,
    pub cli_args: Option<String>,
    pub shell: Option<String>,
    pub pty_id: Option<String>,
}
```

- [ ] **Step 2: Write Snippet model**

Write `src-tauri/src/models/snippet.rs`:
```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Snippet {
    pub id: String,
    pub title: String,
    pub content: String,
    pub category: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateSnippetInput {
    pub title: String,
    pub content: String,
    pub category: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct UpdateSnippetInput {
    pub title: Option<String>,
    pub content: Option<String>,
    pub category: Option<String>,
}
```

- [ ] **Step 3: Update models/mod.rs**

Write `src-tauri/src/models/mod.rs`:
```rust
pub mod session;
pub mod snippet;

pub use session::{Session, CreateSessionInput, UpdateSessionInput};
pub use snippet::{Snippet, CreateSnippetInput, UpdateSnippetInput};
```

- [ ] **Step 4: Commit**

```bash
git add src-tauri/src/models/
git commit -m "feat: add Session and Snippet data models with serde"
```

---

### Task 9: Session CRUD Commands

**Files:**
- Create: `src-tauri/src/commands/session.rs`
- Update: `src-tauri/src/commands/mod.rs`

- [ ] **Step 1: Write session CRUD commands**

Write `src-tauri/src/commands/session.rs`:
```rust
use crate::db::connection::DbState;
use crate::models::{CreateSessionInput, Session, UpdateSessionInput};
use chrono::Utc;
use tauri::State;

#[tauri::command]
pub fn session_create(db: State<DbState>, input: CreateSessionInput) -> Result<Session, String> {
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
        created_at: now.clone(),
        updated_at: now,
    };
    conn.execute(
        "INSERT INTO sessions (id, title, project_path, color, is_favorite, cli_args, shell, pty_id, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
        rusqlite::params![
            session.id, session.title, session.project_path, session.color,
            session.is_favorite as i32, session.cli_args, session.shell,
            session.pty_id, session.created_at, session.updated_at
        ],
    ).map_err(|e| e.to_string())?;
    Ok(session)
}

#[tauri::command]
pub fn session_list(db: State<DbState>) -> Result<Vec<Session>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare(
        "SELECT id, title, project_path, color, is_favorite, cli_args, shell, pty_id, created_at, updated_at
         FROM sessions ORDER BY is_favorite DESC, updated_at DESC"
    ).map_err(|e| e.to_string())?;
    let sessions = stmt.query_map([], |row| {
        Ok(Session {
            id: row.get(0)?,
            title: row.get(1)?,
            project_path: row.get(2)?,
            color: row.get(3)?,
            is_favorite: row.get::<_, i32>(4)? != 0,
            cli_args: row.get(5)?,
            shell: row.get(6)?,
            pty_id: row.get(7)?,
            created_at: row.get(8)?,
            updated_at: row.get(9)?,
        })
    }).map_err(|e| e.to_string())?
    .filter_map(|s| s.ok()).collect();
    Ok(sessions)
}

#[tauri::command]
pub fn session_update(db: State<DbState>, id: String, input: UpdateSessionInput) -> Result<Session, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();

    // Build dynamic SET clause
    let mut sets = vec!["updated_at = ?1".to_string()];
    let mut param_idx = 2;
    let mut params: Vec<Box<dyn rusqlite::types::ToSql>> = vec![Box::new(now.clone())];

    if let Some(ref v) = input.title { sets.push(format!("title = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(ref v) = input.color { sets.push(format!("color = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(v) = input.is_favorite { sets.push(format!("is_favorite = ?{}", param_idx)); params.push(Box::new(v as i32)); param_idx += 1; }
    if let Some(ref v) = input.cli_args { sets.push(format!("cli_args = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(ref v) = input.shell { sets.push(format!("shell = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }
    if let Some(ref v) = input.pty_id { sets.push(format!("pty_id = ?{}", param_idx)); params.push(Box::new(v.clone())); param_idx += 1; }

    params.push(Box::new(id.clone()));
    let sql = format!("UPDATE sessions SET {} WHERE id = ?{}", sets.join(", "), param_idx);
    conn.execute(&sql, rusqlite::params_from_iter(params.iter().map(|p| p.as_ref()))).map_err(|e| e.to_string())?;

    // Fetch updated session
    let mut stmt = conn.prepare(
        "SELECT id, title, project_path, color, is_favorite, cli_args, shell, pty_id, created_at, updated_at FROM sessions WHERE id = ?1"
    ).map_err(|e| e.to_string())?;
    stmt.query_row(rusqlite::params![id], |row| {
        Ok(Session {
            id: row.get(0)?, title: row.get(1)?, project_path: row.get(2)?,
            color: row.get(3)?, is_favorite: row.get::<_, i32>(4)? != 0,
            cli_args: row.get(5)?, shell: row.get(6)?, pty_id: row.get(7)?,
            created_at: row.get(8)?, updated_at: row.get(9)?,
        })
    }).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn session_delete(db: State<DbState>, id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM sessions WHERE id = ?1", rusqlite::params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}
```

> Note: The dynamic SET clause approach avoids overwriting fields that aren't provided.

- [ ] **Step 2: Update commands/mod.rs**

Write `src-tauri/src/commands/mod.rs`:
```rust
pub mod session;
// pub mod snippet;   // Task 10
// pub mod config;    // Task 11
```

- [ ] **Step 3: Commit**

```bash
git add src-tauri/src/commands/
git commit -m "feat: add session CRUD Tauri commands with dynamic update"
```

---

### Task 10: Snippet CRUD Commands

**Files:**
- Create: `src-tauri/src/commands/snippet.rs`
- Update: `src-tauri/src/commands/mod.rs`

- [ ] **Step 1: Write snippet CRUD commands**

Write `src-tauri/src/commands/snippet.rs`:
```rust
use crate::db::connection::DbState;
use crate::models::{CreateSnippetInput, Snippet, UpdateSnippetInput};
use chrono::Utc;
use tauri::State;

#[tauri::command]
pub fn snippet_create(db: State<DbState>, input: CreateSnippetInput) -> Result<Snippet, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let id = uuid::Uuid::new_v4().to_string();
    let snippet = Snippet {
        id: id.clone(),
        title: input.title,
        content: input.content,
        category: input.category,
        created_at: now.clone(),
        updated_at: now,
    };
    conn.execute(
        "INSERT INTO snippets (id, title, content, category, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        rusqlite::params![snippet.id, snippet.title, snippet.content, snippet.category, snippet.created_at, snippet.updated_at],
    ).map_err(|e| e.to_string())?;
    Ok(snippet)
}

#[tauri::command]
pub fn snippet_list(db: State<DbState>) -> Result<Vec<Snippet>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare(
        "SELECT id, title, content, category, created_at, updated_at FROM snippets ORDER BY updated_at DESC"
    ).map_err(|e| e.to_string())?;
    let snippets = stmt.query_map([], |row| {
        Ok(Snippet {
            id: row.get(0)?, title: row.get(1)?, content: row.get(2)?,
            category: row.get(3)?, created_at: row.get(4)?, updated_at: row.get(5)?,
        })
    }).map_err(|e| e.to_string())?
    .filter_map(|s| s.ok()).collect();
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
    conn.execute("DELETE FROM snippets WHERE id = ?1", rusqlite::params![id]).map_err(|e| e.to_string())?;
    Ok(())
}
```

- [ ] **Step 2: Uncomment snippet in commands/mod.rs**

Update `src-tauri/src/commands/mod.rs`:
```rust
pub mod session;
pub mod snippet;
// pub mod config;    // Task 11
```

- [ ] **Step 3: Commit**

```bash
git add src-tauri/src/commands/snippet.rs src-tauri/src/commands/mod.rs
git commit -m "feat: add snippet CRUD Tauri commands"
```

---

### Task 11: Settings Commands

**Files:**
- Create: `src-tauri/src/commands/config.rs`
- Update: `src-tauri/src/commands/mod.rs`

- [ ] **Step 1: Write settings get/set commands**

Write `src-tauri/src/commands/config.rs`:
```rust
use crate::db::connection::DbState;
use serde_json::Value;
use tauri::State;

#[tauri::command]
pub fn config_get(db: State<DbState>, key: String) -> Result<Option<String>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT value FROM settings WHERE key = ?1").map_err(|e| e.to_string())?;
    let result = stmt.query_row(rusqlite::params![key], |row| row.get(0))
        .ok();
    Ok(result)
}

#[tauri::command]
pub fn config_set(db: State<DbState>, key: String, value: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = ?2",
        rusqlite::params![key, value],
    ).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn config_get_all(db: State<DbState>) -> Result<std::collections::HashMap<String, String>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT key, value FROM settings").map_err(|e| e.to_string())?;
    let map: std::collections::HashMap<String, String> = stmt
        .query_map([], |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?)))
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();
    Ok(map)
}
```

- [ ] **Step 2: Update commands/mod.rs**

```rust
pub mod session;
pub mod snippet;
pub mod config;
```

- [ ] **Step 3: Commit**

```bash
git add src-tauri/src/commands/config.rs src-tauri/src/commands/mod.rs
git commit -m "feat: add settings get/set/all Tauri commands"
```

---

### Task 12: Wire Up lib.rs — Register All Commands + DB Init

**Files:**
- Modify: `src-tauri/src/lib.rs`

- [ ] **Step 1: Write lib.rs with all command registrations**

Write `src-tauri/src/lib.rs`:
```rust
mod commands;
mod db;
mod models;

use db::connection::DbState;
use db::migrations;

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
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Session
            commands::session::session_create,
            commands::session::session_list,
            commands::session::session_update,
            commands::session::session_delete,
            // Snippet
            commands::snippet::snippet_create,
            commands::snippet::snippet_list,
            commands::snippet::snippet_update,
            commands::snippet::snippet_delete,
            // Config
            commands::config::config_get,
            commands::config::config_set,
            commands::config::config_get_all,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

- [ ] **Step 2: Add missing Tauri plugins to Cargo.toml**

Run:
```bash
cd D:/Code/AICoder/src-tauri
cargo add tauri-plugin-dialog tauri-plugin-shell
```

- [ ] **Step 3: Verify compilation**

Run:
```bash
cd D:/Code/AICoder/src-tauri
cargo check
```

Expected: Compiles without errors.

- [ ] **Step 4: Verify app starts with database**

Run:
```bash
cd D:/Code/AICoder
npm run tauri dev
```

Expected: Window opens. Check `AppData/Local/com.codepilot.app/codepilot.db` was created.

- [ ] **Step 5: Commit**

```bash
git add src-tauri/
git commit -m "feat: wire up lib.rs with all commands, DB init, migrations, and PTY plugin"
```

---

## Phase 2 Completion Checklist

- [ ] SQLite connection manager with WAL mode
- [ ] Schema migrations (sessions, snippets, settings tables + indexes)
- [ ] Migration unit test passes
- [ ] Session model + CRUD commands (create, list, update, delete)
- [ ] Snippet model + CRUD commands
- [ ] Settings get/set/get_all commands
- [ ] All commands registered in lib.rs
- [ ] tauri-plugin-pty registered
- [ ] App starts, database file created, default settings seeded
- [ ] All changes committed

**Next Phase:** `plan-phase3-frontend-shell.md` — App layout, theme system, sidebar, system tray
