use sqlx::Row;
use tauri::{AppHandle, Manager};

use super::CreationItem;
use crate::db::DbPool;

fn pool(app: &AppHandle) -> sqlx::SqlitePool {
    app.state::<DbPool>().inner().0.clone()
}

fn parse_json_list(raw: &str) -> Vec<String> {
    serde_json::from_str::<Vec<String>>(raw).unwrap_or_default()
}

fn try_json_list(r: &sqlx::sqlite::SqliteRow, col: &str) -> Vec<String> {
    r.try_get::<String, _>(col)
        .ok()
        .map(|s| parse_json_list(&s))
        .unwrap_or_default()
}

fn map_row(r: sqlx::sqlite::SqliteRow) -> CreationItem {
    CreationItem {
        id: r.get("id"),
        kind: r.get("kind"),
        title: r.get("title"),
        headline: r.try_get::<String, _>("headline").unwrap_or_default(),
        body: r.get("body"),
        summary: r.get("summary"),
        cover_url: r.get("cover_url"),
        media: try_json_list(&r, "media_json"),
        tags: try_json_list(&r, "tags_json"),
        platforms: try_json_list(&r, "platforms_json"),
        note_ids: try_json_list(&r, "note_ids_json"),
        image_ids: try_json_list(&r, "image_ids_json"),
        video_ids: try_json_list(&r, "video_ids_json"),
        status: r.get("status"),
        created_at: r.get("created"),
        updated_at: r.get("updated"),
    }
}

const SELECT_COLS: &str = "id, kind, title, headline, body, summary, cover_url, media_json, tags_json,
                platforms_json, note_ids_json, image_ids_json, video_ids_json, status, created, updated";

pub async fn load_all(app: &AppHandle) -> Vec<CreationItem> {
    let p = pool(app);
    sqlx::query(&format!(
        "SELECT {SELECT_COLS} FROM creation_item WHERE yn = 0 ORDER BY updated DESC"
    ))
    .fetch_all(&p)
    .await
    .unwrap_or_default()
    .into_iter()
    .map(map_row)
    .collect()
}

pub async fn load_one(app: &AppHandle, id: &str) -> Option<CreationItem> {
    let p = pool(app);
    sqlx::query(&format!(
        "SELECT {SELECT_COLS} FROM creation_item WHERE id = ? AND yn = 0"
    ))
    .bind(id)
    .fetch_optional(&p)
    .await
    .ok()
    .flatten()
    .map(map_row)
}

pub async fn save(app: &AppHandle, item: &CreationItem) -> Result<(), String> {
    let p = pool(app);
    let media = serde_json::to_string(&item.media).unwrap_or_else(|_| "[]".into());
    let tags = serde_json::to_string(&item.tags).unwrap_or_else(|_| "[]".into());
    let platforms = serde_json::to_string(&item.platforms).unwrap_or_else(|_| "[]".into());
    let note_ids = serde_json::to_string(&item.note_ids).unwrap_or_else(|_| "[]".into());
    let image_ids = serde_json::to_string(&item.image_ids).unwrap_or_else(|_| "[]".into());
    let video_ids = serde_json::to_string(&item.video_ids).unwrap_or_else(|_| "[]".into());
    sqlx::query(
        "INSERT INTO creation_item (
            id, kind, title, headline, body, summary, cover_url, media_json, tags_json,
            platforms_json, note_ids_json, image_ids_json, video_ids_json,
            status, yn, created, updated
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           kind = excluded.kind,
           title = excluded.title,
           headline = excluded.headline,
           body = excluded.body,
           summary = excluded.summary,
           cover_url = excluded.cover_url,
           media_json = excluded.media_json,
           tags_json = excluded.tags_json,
           platforms_json = excluded.platforms_json,
           note_ids_json = excluded.note_ids_json,
           image_ids_json = excluded.image_ids_json,
           video_ids_json = excluded.video_ids_json,
           status = excluded.status,
           yn = 0,
           updated = excluded.updated",
    )
    .bind(&item.id)
    .bind(&item.kind)
    .bind(&item.title)
    .bind(&item.headline)
    .bind(&item.body)
    .bind(&item.summary)
    .bind(&item.cover_url)
    .bind(&media)
    .bind(&tags)
    .bind(&platforms)
    .bind(&note_ids)
    .bind(&image_ids)
    .bind(&video_ids)
    .bind(&item.status)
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
    let n = sqlx::query("UPDATE creation_item SET yn = 1, updated = ? WHERE id = ? AND yn = 0")
        .bind(now)
        .bind(id)
        .execute(&p)
        .await
        .map_err(|e| e.to_string())?
        .rows_affected();
    if n == 0 {
        return Err("条目不存在".into());
    }
    Ok(())
}
