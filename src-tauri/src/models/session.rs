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
    pub terminal_buffer: Option<String>,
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
    pub terminal_buffer: Option<String>,
}
