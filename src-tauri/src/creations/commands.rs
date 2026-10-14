use tauri::AppHandle;

use super::CreationItem;

#[tauri::command]
pub async fn creation_list(app: AppHandle) -> Vec<CreationItem> {
    super::service::list(&app).await
}

#[tauri::command]
pub async fn creation_get(app: AppHandle, id: String) -> Result<CreationItem, String> {
    super::service::get(&app, id).await
}

#[tauri::command]
pub async fn creation_add(
    app: AppHandle,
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
    super::service::add(
        &app,
        kind,
        title,
        headline,
        body,
        summary,
        cover_url,
        media,
        tags,
        platforms,
        note_ids,
        image_ids,
        video_ids,
        status,
    )
    .await
}

#[tauri::command]
pub async fn creation_update(
    app: AppHandle,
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
    super::service::update(
        &app,
        id,
        kind,
        title,
        headline,
        body,
        summary,
        cover_url,
        media,
        tags,
        platforms,
        note_ids,
        image_ids,
        video_ids,
        status,
    )
    .await
}

#[tauri::command]
pub async fn creation_remove(app: AppHandle, id: String) -> Result<(), String> {
    super::service::remove(&app, id).await
}
