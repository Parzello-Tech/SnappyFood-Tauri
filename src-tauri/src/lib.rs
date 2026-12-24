pub mod db;
pub mod models;

use db::{DbState, MealView, NewMealPayload, NewStickerPayload, StickerView, UpdateStickerPayload};
use models::AppSettings;
use tauri::{Manager, State};

#[tauri::command]
fn get_meals(state: State<'_, DbState>) -> Result<Vec<MealView>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::get_all_meals(&conn)
}

#[tauri::command]
fn create_meal(state: State<'_, DbState>, payload: NewMealPayload) -> Result<MealView, String> {
    let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::create_meal(&mut conn, &state.photos_dir, payload)
}

#[tauri::command]
fn update_meal(state: State<'_, DbState>, payload: NewMealPayload) -> Result<MealView, String> {
    let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::update_meal(&mut conn, &state.photos_dir, payload)
}

#[tauri::command]
fn delete_meal(state: State<'_, DbState>, meal_id: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::delete_meal(&conn, &meal_id)
}

#[tauri::command]
fn add_sticker(
    state: State<'_, DbState>,
    meal_id: String,
    payload: NewStickerPayload,
) -> Result<StickerView, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::add_sticker(&conn, &state.photos_dir, &meal_id, payload)
}

#[tauri::command]
fn update_sticker(state: State<'_, DbState>, payload: UpdateStickerPayload) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::update_sticker(&conn, payload)
}

#[tauri::command]
fn delete_sticker(state: State<'_, DbState>, sticker_id: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::delete_sticker(&conn, &sticker_id)
}

#[tauri::command]
fn get_app_settings(state: State<'_, DbState>) -> Result<AppSettings, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::get_app_settings(&conn)
}

#[tauri::command]
fn update_app_settings(state: State<'_, DbState>, settings: AppSettings) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::update_app_settings(&conn, settings)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("Gagal mendapatkan app_data_dir: {e}"))?;
            let db_state = db::init_db(&app_data_dir)?;
            app.manage(db_state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_meals,
            create_meal,
            update_meal,
            delete_meal,
            add_sticker,
            update_sticker,
            delete_sticker,
            get_app_settings,
            update_app_settings,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
