use tauri::AppHandle;

use super::repository as repo;
use super::{new_id, normalize_kind, normalize_status, now_ms, CreationItem};

async fn normalize_tags(app: &AppHandle, tags: Vec<String>) -> Result<Vec<String>, String> {
    crate::tags::service::ensure_names(app, tags).await
}

pub async fn list(app: &AppHandle) -> Vec<CreationItem> {
    repo::load_all(app).await
}

pub async fn get(app: &AppHandle, id: String) -> Result<CreationItem, String> {
    repo::load_one(app, &id)
        .await
        .ok_or_else(|| "条目不存在".to_string())
}

pub async fn add(
    app: &AppHandle,
    kind: String,
    title: String,
    headline: Option<String>,
    body: String,
    summary: Option<String>,
    cover_url: Option<String>,
    media: Option<Vec<String>>,
    tags: Option<Vec<String>>,
    platforms: Option<Vec<String>>,
    note_ids: Option<Vec<String>>,
    image_ids: Option<Vec<String>>,
    video_ids: Option<Vec<String>>,
    status: Option<String>,
) -> Result<CreationItem, String> {
    let kind = normalize_kind(&kind)?;
    let title = title.trim().to_string();
    let headline = headline.unwrap_or_default().trim().to_string();
    let body = body.trim().to_string();
    if title.is_empty() && headline.is_empty() && body.is_empty() {
        return Err("请填写创作标题、平台标题或正文".into());
    }
    let tags = normalize_tags(app, tags.unwrap_or_default()).await?;
    let now = now_ms();
    let item = CreationItem {
        id: new_id(),
        kind,
        title: if title.is_empty() {
            if !headline.is_empty() {
                headline.clone()
            } else {
                body.chars().take(40).collect::<String>()
            }
        } else {
            title
        },
        headline,
        body,
        summary: summary.unwrap_or_default().trim().to_string(),
        cover_url: cover_url.unwrap_or_default().trim().to_string(),
        media: media.unwrap_or_default(),
        tags,
        platforms: platforms.unwrap_or_default(),
        note_ids: note_ids.unwrap_or_default(),
        image_ids: image_ids.unwrap_or_default(),
        video_ids: video_ids.unwrap_or_default(),
        status: normalize_status(status.as_deref().unwrap_or("draft")),
        created_at: now,
        updated_at: now,
    };
    repo::save(app, &item).await?;
    Ok(item)
}

pub async fn update(
    app: &AppHandle,
    id: String,
    kind: Option<String>,
    title: Option<String>,
    headline: Option<String>,
    body: Option<String>,
    summary: Option<String>,
    cover_url: Option<String>,
    media: Option<Vec<String>>,
    tags: Option<Vec<String>>,
    platforms: Option<Vec<String>>,
    note_ids: Option<Vec<String>>,
    image_ids: Option<Vec<String>>,
    video_ids: Option<Vec<String>>,
    status: Option<String>,
) -> Result<CreationItem, String> {
    let mut item = repo::load_one(app, &id)
        .await
        .ok_or_else(|| "条目不存在".to_string())?;
    if let Some(k) = kind {
        item.kind = normalize_kind(&k)?;
    }
    if let Some(t) = title {
        item.title = t.trim().to_string();
    }
    if let Some(h) = headline {
        item.headline = h.trim().to_string();
    }
    if let Some(b) = body {
        item.body = b.trim().to_string();
    }
    if let Some(s) = summary {
        item.summary = s.trim().to_string();
    }
    if let Some(c) = cover_url {
        item.cover_url = c.trim().to_string();
    }
    if let Some(m) = media {
        item.media = m;
    }
    if let Some(t) = tags {
        item.tags = normalize_tags(app, t).await?;
    }
    if let Some(p) = platforms {
        item.platforms = p;
    }
    if let Some(n) = note_ids {
        item.note_ids = n;
    }
    if let Some(i) = image_ids {
        item.image_ids = i;
    }
    if let Some(v) = video_ids {
        item.video_ids = v;
    }
    if let Some(s) = status {
        item.status = normalize_status(&s);
    }
    if item.title.is_empty() && item.headline.is_empty() && item.body.is_empty() {
        return Err("请填写创作标题、平台标题或正文".into());
    }
    if item.title.is_empty() {
        item.title = if !item.headline.is_empty() {
            item.headline.clone()
        } else {
            item.body.chars().take(40).collect()
        };
    }
    item.updated_at = now_ms();
    repo::save(app, &item).await?;
    Ok(item)
}

pub async fn remove(app: &AppHandle, id: String) -> Result<(), String> {
    repo::soft_delete(app, &id).await
}
