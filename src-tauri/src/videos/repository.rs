use sqlx::Row;
use tauri::{AppHandle, Manager};

use super::GeneratedVideo;
use crate::db::DbPool;

fn pool(app: &AppHandle) -> sqlx::SqlitePool {
    app.state::<DbPool>().inner().0.clone()
}

fn parse_tags(raw: &str) -> Vec<String> {
    serde_json::from_str::<Vec<String>>(raw).unwrap_or_default()
}

pub async fn save(app: &AppHandle, video: &GeneratedVideo) {
    let p = pool(app);
    let tags = serde_json::to_string(&video.tags).unwrap_or_else(|_| "[]".into());
    let _ = sqlx::query(
        "INSERT INTO videos (id, prompt, model, size, seconds, path, remote_id, remark, tags, created, updated)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           prompt    = excluded.prompt,
           model     = excluded.model,
           size      = excluded.size,
           seconds   = excluded.seconds,
           path      = excluded.path,
           remote_id = excluded.remote_id,
           remark    = excluded.remark,
           tags      = excluded.tags,
           updated   = excluded.updated",
    )
    .bind(&video.id)
    .bind(&video.prompt)
    .bind(&video.model)
    .bind(&video.size)
    .bind(&video.seconds)
    .bind(&video.path)
    .bind(&video.remote_id)
    .bind(&video.remark)
    .bind(&tags)
    .bind(video.created)
    .bind(video.updated)
    .execute(&p)
    .await;
}

pub async fn delete(app: &AppHandle, id: &str) {
    let p = pool(app);
    let _ = sqlx::query("DELETE FROM videos WHERE id = ?")
        .bind(id)
        .execute(&p)
        .await;
}

pub async fn load_all(app: &AppHandle) -> Vec<GeneratedVideo> {
    let p = pool(app);
    sqlx::query(
        "SELECT id, prompt, model, size, seconds, path, remote_id, remark, tags, created, updated
         FROM videos ORDER BY created DESC",
    )
    .fetch_all(&p)
    .await
    .unwrap_or_default()
    .into_iter()
    .map(|r| {
        let tags_raw: String = r.try_get("tags").unwrap_or_else(|_| "[]".into());
        GeneratedVideo {
            id: r.get("id"),
            prompt: r.get("prompt"),
            model: r.get("model"),
            size: r.get("size"),
            seconds: r.get("seconds"),
            path: r.get("path"),
            remote_id: r.get("remote_id"),
            remark: r.get("remark"),
            tags: parse_tags(&tags_raw),
            created: r.get("created"),
            updated: r.get("updated"),
        }
    })
    .collect()
}
