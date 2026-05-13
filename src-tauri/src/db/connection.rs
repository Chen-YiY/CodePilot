use rusqlite::{Connection, Result};
use std::path::PathBuf;
use std::sync::Mutex;

pub struct DbState {
    pub conn: Mutex<Connection>,
    pub data_dir: Mutex<PathBuf>,
}

impl DbState {
    pub fn new(data_dir: PathBuf) -> Result<Self, Box<dyn std::error::Error>> {
        std::fs::create_dir_all(&data_dir)?;
        let db_path = data_dir.join("codepilot.db");
        let conn = Connection::open(&db_path)?;
        conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;
        Ok(Self {
            conn: Mutex::new(conn),
            data_dir: Mutex::new(data_dir),
        })
    }

    /// 迁移数据库到新目录：关闭连接 → 复制文件 → 重新打开
    /// 单次锁持有，避免竞态条件
    pub fn migrate_to(&self, new_dir: PathBuf) -> Result<(), Box<dyn std::error::Error>> {
        std::fs::create_dir_all(&new_dir)?;

        let mut conn_guard = self.conn.lock().map_err(|e| e.to_string())?;
        let old_dir = self.data_dir.lock().map_err(|e| e.to_string())?.clone();

        // checkpoint 并关闭旧连接
        let _ = conn_guard.execute_batch("PRAGMA wal_checkpoint(TRUNCATE);");
        let old = std::mem::replace(&mut *conn_guard, Connection::open_in_memory()?);
        old.close().map_err(|(_, e)| e)?;

        // 复制数据库文件
        for name in &["codepilot.db", "codepilot.db-wal", "codepilot.db-shm"] {
            let src = old_dir.join(name);
            if src.exists() {
                let dst = new_dir.join(name);
                std::fs::copy(&src, &dst)?;
            }
        }

        // 在新目录打开数据库
        let new_db_path = new_dir.join("codepilot.db");
        let new_conn = Connection::open(&new_db_path)?;
        new_conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;
        let temp = std::mem::replace(&mut *conn_guard, new_conn);
        drop(temp);
        drop(conn_guard);

        *self.data_dir.lock().map_err(|e| e.to_string())? = new_dir;
        Ok(())
    }

    /// 获取数据库文件总大小
    pub fn get_db_size(&self) -> Result<u64, String> {
        let dir = self.data_dir.lock().map_err(|e| e.to_string())?.clone();
        let mut total: u64 = 0;
        for name in &["codepilot.db", "codepilot.db-wal", "codepilot.db-shm"] {
            let path = dir.join(name);
            if let Ok(meta) = std::fs::metadata(&path) {
                total += meta.len();
            }
        }
        Ok(total)
    }

    /// 获取当前数据目录路径
    pub fn get_data_dir(&self) -> Result<PathBuf, String> {
        Ok(self.data_dir.lock().map_err(|e| e.to_string())?.clone())
    }
}
