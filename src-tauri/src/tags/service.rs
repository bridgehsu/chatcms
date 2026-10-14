use tauri::AppHandle;

use super::repository as repo;
use super::{new_id, normalize_name, now_ms, TagItem};

pub async fn list(app: &AppHandle) -> Vec<TagItem> {
    repo::load_all(app).await
}

pub async fn add(
    app: &AppHandle,
    name: String,
    color: Option<String>,
    notes: Option<String>,
) -> Result<TagItem, String> {
    let name = normalize_name(&name)?;
    if repo::find_by_name(app, &name).await.is_some() {
        return Err(format!("标签「{name}」已存在"));
    }
    let now = now_ms();
    let item = TagItem {
        id: new_id(),
        name,
        color: color.unwrap_or_default().trim().to_string(),
        notes: notes.unwrap_or_default().trim().to_string(),
        created_at: now,
        updated_at: now,
    };
    repo::save(app, &item).await?;
    Ok(item)
}

pub async fn update(
    app: &AppHandle,
    id: String,
    name: Option<String>,
    color: Option<String>,
    notes: Option<String>,
) -> Result<TagItem, String> {
    let mut item = repo::load_one(app, &id)
        .await
        .ok_or_else(|| "标签不存在".to_string())?;
    if let Some(n) = name {
        let n = normalize_name(&n)?;
        if let Some(other) = repo::find_by_name(app, &n).await {
            if other.id != item.id {
                return Err(format!("标签「{n}」已存在"));
            }
        }
        item.name = n;
    }
    if let Some(c) = color {
        item.color = c.trim().to_string();
    }
    if let Some(n) = notes {
        item.notes = n.trim().to_string();
    }
    item.updated_at = now_ms();
    repo::save(app, &item).await?;
    Ok(item)
}

pub async fn remove(app: &AppHandle, id: String) -> Result<(), String> {
    repo::soft_delete(app, &id).await
}

/// 按名称确保标签存在（创作 / 素材保存时调用）；返回规范名称列表
pub async fn ensure_names(app: &AppHandle, names: Vec<String>) -> Result<Vec<String>, String> {
    let mut out = Vec::new();
    for raw in names {
        let Ok(name) = normalize_name(&raw) else {
            continue;
        };
        if out.iter().any(|n: &String| n.eq_ignore_ascii_case(&name)) {
            continue;
        }
        if repo::find_by_name(app, &name).await.is_none() {
            let now = now_ms();
            let item = TagItem {
                id: new_id(),
                name: name.clone(),
                color: String::new(),
                notes: String::new(),
                created_at: now,
                updated_at: now,
            };
            repo::save(app, &item).await?;
        }
        out.push(name);
    }
    Ok(out)
}
