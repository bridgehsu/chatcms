use sqlx::Row;
use tauri::{AppHandle, Manager};

use super::TagItem;
use crate::db::DbPool;

fn pool(app: &AppHandle) -> sqlx::SqlitePool {
    app.state::<DbPool>().inner().0.clone()
}

fn map_row(r: sqlx::sqlite::SqliteRow) -> TagItem {
    TagItem {
        id: r.get("id"),
        name: r.get("name"),
        color: r.get("color"),
        notes: r.get("notes"),
        created_at: r.get("created"),
        updated_at: r.get("updated"),
    }
}

pub async fn load_all(app: &AppHandle) -> Vec<TagItem> {
    let p = pool(app);
    sqlx::query(
        "SELECT id, name, color, notes, created, updated
         FROM tag_item WHERE yn = 0 ORDER BY updated DESC",
    )
    .fetch_all(&p)
    .await
    .unwrap_or_default()
    .into_iter()
    .map(map_row)
    .collect()
}

pub async fn load_one(app: &AppHandle, id: &str) -> Option<TagItem> {
    let p = pool(app);
    sqlx::query(
        "SELECT id, name, color, notes, created, updated
         FROM tag_item WHERE id = ? AND yn = 0",
    )
    .bind(id)
    .fetch_optional(&p)
    .await
    .ok()
    .flatten()
    .map(map_row)
}

pub async fn find_by_name(app: &AppHandle, name: &str) -> Option<TagItem> {
    let p = pool(app);
    sqlx::query(
        "SELECT id, name, color, notes, created, updated
         FROM tag_item WHERE name = ? AND yn = 0 COLLATE NOCASE",
    )
    .bind(name)
    .fetch_optional(&p)
    .await
    .ok()
    .flatten()
    .map(map_row)
}

pub async fn save(app: &AppHandle, item: &TagItem) -> Result<(), String> {
    let p = pool(app);
    sqlx::query(
        "INSERT INTO tag_item (id, name, color, notes, yn, created, updated)
         VALUES (?, ?, ?, ?, 0, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           color = excluded.color,
           notes = excluded.notes,
           yn = 0,
           updated = excluded.updated",
    )
    .bind(&item.id)
    .bind(&item.name)
    .bind(&item.color)
    .bind(&item.notes)
    .bind(item.created_at)
    .bind(item.updated_at)
    .execute(&p)
    .await
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub async fn soft_delete(app: &AppHandle, id: &str) -> Result<(), String> {
    let p = pool(app);
    let now = super::now_ms();
    let n = sqlx::query("UPDATE tag_item SET yn = 1, updated = ? WHERE id = ? AND yn = 0")
        .bind(now)
        .bind(id)
        .execute(&p)
        .await
        .map_err(|e| e.to_string())?
        .rows_affected();
    if n == 0 {
        return Err("标签不存在".into());
    }
    Ok(())
}
