//! 创作发布 · 动态 / 文章 / 视频草稿与分发条目

pub mod commands;
pub mod repository;
pub mod service;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreationItem {
    pub id: String,
    /// dynamic | article | video
    pub kind: String,
    /// 创作列表显示名
    pub title: String,
    /// 平台侧标题（动态 / 文章 / 视频）
    #[serde(default)]
    pub headline: String,
    pub body: String,
    #[serde(default)]
    pub summary: String,
    #[serde(default)]
    pub cover_url: String,
    #[serde(default)]
    pub media: Vec<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub platforms: Vec<String>,
    /// 关联内容管理笔记 id
    #[serde(default)]
    pub note_ids: Vec<String>,
    /// 关联图片工厂 id
    #[serde(default)]
    pub image_ids: Vec<String>,
    /// 关联视频工厂 id
    #[serde(default)]
    pub video_ids: Vec<String>,
    /// draft | ready | published | failed
    pub status: String,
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

pub fn normalize_kind(kind: &str) -> Result<String, String> {
    match kind.trim() {
        "dynamic" | "article" | "video" => Ok(kind.trim().to_string()),
        _ => Err("类型须为 dynamic / article / video".into()),
    }
}

pub fn normalize_status(status: &str) -> String {
    match status.trim() {
        "ready" | "published" | "failed" => status.trim().to_string(),
        _ => "draft".into(),
    }
}
