//! 标签管理 · 跨内容 / 创作 / 图片 / 视频共用词表

pub mod commands;
pub mod repository;
pub mod service;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TagItem {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub color: String,
    #[serde(default)]
    pub notes: String,
    pub created_at: i64,
    pub updated_at: i64,
}

pub fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

pub fn new_id() -> String {
    uuid::Uuid::new_v4().to_string()
}

pub fn normalize_name(name: &str) -> Result<String, String> {
    let n = name.trim().to_string();
    if n.is_empty() {
        return Err("标签名不能为空".into());
    }
    if n.chars().count() > 40 {
        return Err("标签名最多 40 字".into());
    }
    Ok(n)
}
