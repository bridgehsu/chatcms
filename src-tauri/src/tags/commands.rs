use tauri::AppHandle;

use super::TagItem;

#[tauri::command]
pub async fn tag_list(app: AppHandle) -> Vec<TagItem> {
    super::service::list(&app).await
}

#[tauri::command]
pub async fn tag_add(
    app: AppHandle,
    name: String,
    color: Option<String>,
    notes: Option<String>,
) -> Result<TagItem, String> {
    super::service::add(&app, name, color, notes).await
}

#[tauri::command]
pub async fn tag_update(
    app: AppHandle,
    id: String,
    name: Option<String>,
    color: Option<String>,
    notes: Option<String>,
) -> Result<TagItem, String> {
    super::service::update(&app, id, name, color, notes).await
}

#[tauri::command]
pub async fn tag_remove(app: AppHandle, id: String) -> Result<(), String> {
    super::service::remove(&app, id).await
}

#[tauri::command]
pub async fn tag_ensure(app: AppHandle, names: Vec<String>) -> Result<Vec<String>, String> {
    super::service::ensure_names(&app, names).await
}
