use sqlx::Row;
use tauri::{AppHandle, Manager};

use super::GeneratedImage;
use crate::db::DbPool;

fn pool(app: &AppHandle) -> sqlx::SqlitePool {
    app.state::<DbPool>().inner().0.clone()
}

fn parse_tags(raw: &str) -> Vec<String> {
    serde_json::from_str::<Vec<String>>(raw).unwrap_or_default()
}

pub async fn save(app: &AppHandle, image: &GeneratedImage) {
    let p = pool(app);
    let tags = serde_json::to_string(&image.tags).unwrap_or_else(|_| "[]".into());
    let _ = sqlx::query(
        "INSERT INTO images (id, prompt, model, size, path, remark, tags, created, updated)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           prompt  = excluded.prompt,
           model   = excluded.model,
           size    = excluded.size,
           path    = excluded.path,
           remark  = excluded.remark,
           tags    = excluded.tags,
           updated = excluded.updated",
    )
    .bind(&image.id)
    .bind(&image.prompt)
    .bind(&image.model)
    .bind(&image.size)
    .bind(&image.path)
    .bind(&image.remark)
    .bind(&tags)
    .bind(image.created)
    .bind(image.updated)
    .execute(&p)
    .await;
}

pub async fn delete(app: &AppHandle, id: &str) {
    let p = pool(app);
    let _ = sqlx::query("DELETE FROM images WHERE id = ?")
        .bind(id)
        .execute(&p)
        .await;
}

pub async fn load_all(app: &AppHandle) -> Vec<GeneratedImage> {
    let p = pool(app);
    sqlx::query(
        "SELECT id, prompt, model, size, path, remark, tags, created, updated
         FROM images ORDER BY created DESC",
    )
    .fetch_all(&p)
    .await
    .unwrap_or_default()
    .into_iter()
    .map(|r| {
        let tags_raw: String = r.try_get("tags").unwrap_or_else(|_| "[]".into());
        GeneratedImage {
            id: r.get("id"),
            prompt: r.get("prompt"),
            model: r.get("model"),
            size: r.get("size"),
            path: r.get("path"),
            remark: r.get("remark"),
            tags: parse_tags(&tags_raw),
            created: r.get("created"),
            updated: r.get("updated"),
        }
    })
    .collect()
}
