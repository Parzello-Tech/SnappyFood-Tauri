use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use crate::models::{
    AppSettings, BoundingBox, FoodCategory, FoodSticker, MealMood, MealRecord, MealType,
};

pub struct DbState {
    pub conn: Mutex<Connection>,
    pub photos_dir: PathBuf,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewStickerPayload {
    pub id: String,
    pub name: String,
    pub price: i64,
    pub calories: Option<i32>,
    pub category: String,
    pub emoji: String,
    pub note: Option<String>,
    pub cutout_url: Option<String>,
    pub bbox: Option<BoundingBox>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewMealPayload {
    pub id: String,
    pub date: String,
    pub time: String,
    pub meal_type: String,
    pub title: String,
    pub location: Option<String>,
    pub mood: Option<String>,
    pub note: Option<String>,
    pub photo_original_url: Option<String>,
    pub stickers: Vec<NewStickerPayload>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateStickerPayload {
    pub id: String,
    pub meal_id: String,
    pub name: String,
    pub price: i64,
    pub calories: Option<i32>,
    pub category: String,
    pub emoji: String,
    pub note: Option<String>,
    pub is_favorite: Option<bool>,
}

/// DTO yang dikirim ke frontend (menyertakan data URL gambar agar tampil langsung di WebView)
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StickerView {
    pub id: String,
    pub meal_id: String,
    pub name: String,
    pub price: i64,
    pub calories: Option<i32>,
    pub category: String,
    pub sticker_image_path: Option<String>,
    pub cutout_url: Option<String>,
    pub bbox: Option<BoundingBox>,
    pub emoji: String,
    pub is_favorite: bool,
    pub note: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MealView {
    pub id: String,
    pub date: String,
    pub time: String,
    pub meal_type: String,
    pub title: String,
    pub location: Option<String>,
    pub mood: Option<String>,
    pub original_photo_path: Option<String>,
    pub photo_original_url: Option<String>,
    pub note: Option<String>,
    pub stickers: Vec<StickerView>,
    pub created_at: String,
    pub updated_at: String,
}

pub fn init_db(app_data_dir: &Path) -> Result<DbState, String> {
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Gagal membuat folder AppData: {e}"))?;

    let photos_dir = app_data_dir.join("photos");
    fs::create_dir_all(&photos_dir)
        .map_err(|e| format!("Gagal membuat folder photos: {e}"))?;

    let db_path = app_data_dir.join("snappy_food.db");
    let conn = Connection::open(&db_path)
        .map_err(|e| format!("Gagal membuka SQLite: {e}"))?;

    conn.execute_batch(include_str!("../schema.sql"))
        .map_err(|e| format!("Gagal inisialisasi schema SQLite: {e}"))?;

    // Safe migration: upgrade old `meals` table CHECK constraint if it doesn't include 'brunch'
    let table_sql: String = conn
        .query_row(
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'meals'",
            [],
            |row| row.get(0),
        )
        .unwrap_or_default();
    if !table_sql.is_empty() && !table_sql.contains("coffeeshop") {
        let _ = conn.execute_batch(
            "PRAGMA foreign_keys = OFF;
             BEGIN;
             CREATE TABLE meals_new (
                 id                  TEXT PRIMARY KEY,
                 date                TEXT NOT NULL,
                 time                TEXT NOT NULL,
                 meal_type           TEXT NOT NULL CHECK (
                                         meal_type IN (
                                             'sarapan', 'makan_siang', 'makan_malam',
                                             'camilan', 'dessert', 'minuman',
                                             'coffeeshop', 'restoran', 'jajan_malam'
                                         )
                                     ),
                 title               TEXT NOT NULL,
                 location            TEXT,
                 mood                TEXT CHECK (
                                         mood IN ('enak_banget', 'bikin_nagih', 'lumayan', 'biasa_aja')
                                     ),
                 original_photo_path TEXT,
                 note                TEXT,
                 created_at          TEXT NOT NULL,
                 updated_at          TEXT NOT NULL
             );
             INSERT INTO meals_new SELECT * FROM meals;
             DROP TABLE meals;
             ALTER TABLE meals_new RENAME TO meals;
             CREATE INDEX IF NOT EXISTS idx_meals_date ON meals(date);
             CREATE INDEX IF NOT EXISTS idx_meals_type ON meals(meal_type);
             COMMIT;
             PRAGMA foreign_keys = ON;",
        );
    }

    Ok(DbState {
        conn: Mutex::new(conn),
        photos_dir,
    })
}

fn now_iso_stub() -> String {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    format!("{secs}")
}

fn meal_type_to_db(label: &str) -> &'static str {
    match label.to_lowercase().as_str() {
        "sarapan" => "sarapan",
        "makan siang" | "makan_siang" => "makan_siang",
        "makan malam" | "makan_malam" => "makan_malam",
        "camilan" => "camilan",
        "dessert" => "dessert",
        "minuman" => "minuman",
        "coffeeshop" => "coffeeshop",
        "restoran" => "restoran",
        "jajan malam" | "jajan_malam" => "jajan_malam",
        _ => "makan_siang",
    }
}

fn meal_type_to_label(db_val: &str) -> &'static str {
    match db_val {
        "sarapan" => "Sarapan",
        "makan_siang" => "Makan Siang",
        "makan_malam" => "Makan Malam",
        "camilan" => "Camilan",
        "dessert" => "Dessert",
        "minuman" => "Minuman",
        "coffeeshop" => "Coffeeshop",
        "restoran" => "Restoran",
        "jajan_malam" => "Jajan Malam",
        _ => "Makan Siang",
    }
}

fn category_to_db(label: &str) -> &'static str {
    match label.to_lowercase().as_str() {
        "makanan utama" | "makanan_utama" => "makanan_utama",
        "minuman" => "minuman",
        "camilan" => "camilan",
        "dessert" => "dessert",
        "buah" => "buah",
        _ => "makanan_utama",
    }
}

fn category_to_label(db_val: &str) -> &'static str {
    match db_val {
        "makanan_utama" => "Makanan Utama",
        "minuman" => "Minuman",
        "camilan" => "Camilan",
        "dessert" => "Dessert",
        "buah" => "Buah",
        _ => "Makanan Utama",
    }
}

fn mood_to_db(label: &str) -> Option<&'static str> {
    match label.to_lowercase().as_str() {
        "enak banget" | "enak_banget" => Some("enak_banget"),
        "bikin nagih" | "bikin_nagih" => Some("bikin_nagih"),
        "lumayan" => Some("lumayan"),
        "biasa aja" | "biasa_aja" => Some("biasa_aja"),
        _ => None,
    }
}

fn mood_to_label(db_val: &str) -> Option<&'static str> {
    match db_val {
        "enak_banget" => Some("Enak banget"),
        "bikin_nagih" => Some("Bikin nagih"),
        "lumayan" => Some("Lumayan"),
        "biasa_aja" => Some("Biasa aja"),
        _ => None,
    }
}

/// Pastikan tipe model Rust tetap terhubung (menghindari dead_code warning)
#[allow(dead_code)]
fn _keep_models_referenced(_: Option<(MealType, FoodCategory, MealMood, MealRecord, FoodSticker)>) {}

fn save_data_url_to_file(photos_dir: &Path, stem: &str, data_url: &str) -> Option<String> {
    let (header, b64) = data_url.split_once(",")?;
    let ext = if header.contains("image/png") {
        "png"
    } else if header.contains("image/webp") {
        "webp"
    } else {
        "jpg"
    };

    let bytes = STANDARD.decode(b64.trim()).ok()?;
    let file_path = photos_dir.join(format!("{stem}.{ext}"));
    fs::write(&file_path, bytes).ok()?;
    Some(file_path.to_string_lossy().to_string())
}

fn read_file_as_data_url(path: &str) -> Option<String> {
    let p = Path::new(path);
    let bytes = fs::read(p).ok()?;
    let mime = match p.extension().and_then(|s| s.to_str()).unwrap_or("jpg") {
        "png" => "image/png",
        "webp" => "image/webp",
        _ => "image/jpeg",
    };
    Some(format!("data:{mime};base64,{}", STANDARD.encode(bytes)))
}

fn fetch_stickers_for_meal(conn: &Connection, meal_id: &str) -> Result<Vec<StickerView>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, meal_id, name, price, calories, category, sticker_image_path,
                    bbox_x, bbox_y, bbox_width, bbox_height,
                    emoji, is_favorite, note, created_at, updated_at
             FROM food_stickers
             WHERE meal_id = ?1
             ORDER BY created_at ASC, id ASC",
        )
        .map_err(|e| format!("Gagal query stiker: {e}"))?;

    let rows = stmt
        .query_map(params![meal_id], |row| {
            let sticker_path: Option<String> = row.get(6)?;
            let bx: Option<f32> = row.get(7)?;
            let by: Option<f32> = row.get(8)?;
            let bw: Option<f32> = row.get(9)?;
            let bh: Option<f32> = row.get(10)?;
            let bbox = match (bx, by, bw, bh) {
                (Some(x), Some(y), Some(width), Some(height)) => Some(BoundingBox {
                    x,
                    y,
                    width,
                    height,
                }),
                _ => None,
            };
            let cat_db: String = row.get(5)?;
            let fav: i32 = row.get(12)?;
            let cutout_url = sticker_path.as_deref().and_then(read_file_as_data_url);

            Ok(StickerView {
                id: row.get(0)?,
                meal_id: row.get(1)?,
                name: row.get(2)?,
                price: row.get(3)?,
                calories: row.get(4)?,
                category: category_to_label(&cat_db).to_string(),
                sticker_image_path: sticker_path,
                cutout_url,
                bbox,
                emoji: row.get(11)?,
                is_favorite: fav != 0,
                note: row.get(13)?,
                created_at: row.get(14)?,
                updated_at: row.get(15)?,
            })
        })
        .map_err(|e| format!("Gagal membaca baris stiker: {e}"))?;

    let mut items = Vec::new();
    for r in rows {
        items.push(r.map_err(|e| format!("Gagal decode stiker: {e}"))?);
    }
    Ok(items)
}

pub fn get_all_meals(conn: &Connection) -> Result<Vec<MealView>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, date, time, meal_type, title, location, mood,
                    original_photo_path, note, created_at, updated_at
             FROM meals
             ORDER BY date DESC, time DESC, created_at DESC",
        )
        .map_err(|e| format!("Gagal query meals: {e}"))?;

    let raw_meals = stmt
        .query_map([], |row| {
            let meal_type_db: String = row.get(3)?;
            let mood_db: Option<String> = row.get(6)?;
            let photo_path: Option<String> = row.get(7)?;
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
                meal_type_to_label(&meal_type_db).to_string(),
                row.get::<_, String>(4)?,
                row.get::<_, Option<String>>(5)?,
                mood_db.as_deref().and_then(mood_to_label).map(|s| s.to_string()),
                photo_path,
                row.get::<_, Option<String>>(8)?,
                row.get::<_, String>(9)?,
                row.get::<_, String>(10)?,
            ))
        })
        .map_err(|e| format!("Gagal membaca baris meals: {e}"))?;

    let mut meals = Vec::new();
    for r in raw_meals {
        let (id, date, time, meal_type, title, location, mood, original_photo_path, note, created_at, updated_at) =
            r.map_err(|e| format!("Gagal decode meal: {e}"))?;
        let stickers = fetch_stickers_for_meal(conn, &id)?;
        let photo_original_url = original_photo_path
            .as_deref()
            .and_then(read_file_as_data_url);

        meals.push(MealView {
            id,
            date,
            time,
            meal_type,
            title,
            location,
            mood,
            original_photo_path,
            photo_original_url,
            note,
            stickers,
            created_at,
            updated_at,
        });
    }

    Ok(meals)
}

pub fn create_meal(
    conn: &mut Connection,
    photos_dir: &Path,
    payload: NewMealPayload,
) -> Result<MealView, String> {
    let ts = now_iso_stub();
    let orig_path = payload
        .photo_original_url
        .as_deref()
        .and_then(|url| save_data_url_to_file(photos_dir, &format!("orig_{}", payload.id), url));

    let tx = conn
        .transaction()
        .map_err(|e| format!("Gagal memulai transaksi: {e}"))?;

    tx.execute(
        "INSERT INTO meals (
            id, date, time, meal_type, title, location, mood,
            original_photo_path, note, created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
        params![
            payload.id,
            payload.date,
            payload.time,
            meal_type_to_db(&payload.meal_type),
            payload.title,
            payload.location,
            payload.mood.as_deref().and_then(mood_to_db),
            orig_path,
            payload.note,
            ts,
            ts,
        ],
    )
    .map_err(|e| format!("Gagal menyimpan meal: {e}"))?;

    let mut sticker_views = Vec::new();
    for s in payload.stickers {
        let stk_path = s
            .cutout_url
            .as_deref()
            .and_then(|url| save_data_url_to_file(photos_dir, &format!("stk_{}", s.id), url));

        let (bx, by, bw, bh) = match &s.bbox {
            Some(b) => (Some(b.x), Some(b.y), Some(b.width), Some(b.height)),
            None => (None, None, None, None),
        };

        tx.execute(
            "INSERT INTO food_stickers (
                id, meal_id, name, price, calories, category, sticker_image_path,
                bbox_x, bbox_y, bbox_width, bbox_height,
                emoji, is_favorite, note, created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 0, ?13, ?14, ?15)",
            params![
                s.id,
                payload.id,
                s.name,
                s.price,
                s.calories,
                category_to_db(&s.category),
                stk_path,
                bx,
                by,
                bw,
                bh,
                s.emoji,
                s.note,
                ts,
                ts,
            ],
        )
        .map_err(|e| format!("Gagal menyimpan stiker: {e}"))?;

        sticker_views.push(StickerView {
            id: s.id,
            meal_id: payload.id.clone(),
            name: s.name,
            price: s.price,
            calories: s.calories,
            category: s.category,
            sticker_image_path: stk_path,
            cutout_url: s.cutout_url,
            bbox: s.bbox,
            emoji: s.emoji,
            is_favorite: false,
            note: s.note,
            created_at: ts.clone(),
            updated_at: ts.clone(),
        });
    }

    tx.commit()
        .map_err(|e| format!("Gagal commit transaksi: {e}"))?;

    Ok(MealView {
        id: payload.id,
        date: payload.date,
        time: payload.time,
        meal_type: payload.meal_type,
        title: payload.title,
        location: payload.location,
        mood: payload.mood,
        original_photo_path: orig_path,
        photo_original_url: payload.photo_original_url,
        note: payload.note,
        stickers: sticker_views,
        created_at: ts.clone(),
        updated_at: ts,
    })
}

pub fn delete_meal(conn: &Connection, meal_id: &str) -> Result<(), String> {
    let orig_path: Option<String> = conn
        .query_row(
            "SELECT original_photo_path FROM meals WHERE id = ?1",
            params![meal_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(|e| format!("Gagal mencari meal: {e}"))?
        .flatten();

    let mut stk_paths = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT sticker_image_path FROM food_stickers WHERE meal_id = ?1",
    ) {
        if let Ok(rows) = stmt.query_map(params![meal_id], |row| {
            row.get::<_, Option<String>>(0)
        }) {
            for p in rows.flatten().flatten() {
                stk_paths.push(p);
            }
        }
    }

    conn.execute("DELETE FROM meals WHERE id = ?1", params![meal_id])
        .map_err(|e| format!("Gagal menghapus meal: {e}"))?;

    if let Some(p) = orig_path {
        let _ = fs::remove_file(p);
    }
    for p in stk_paths {
        let _ = fs::remove_file(p);
    }

    Ok(())
}

pub fn add_sticker(
    conn: &Connection,
    photos_dir: &Path,
    meal_id: &str,
    s: NewStickerPayload,
) -> Result<StickerView, String> {
    let ts = now_iso_stub();
    let stk_path = s
        .cutout_url
        .as_deref()
        .and_then(|url| save_data_url_to_file(photos_dir, &format!("stk_{}", s.id), url));

    let (bx, by, bw, bh) = match &s.bbox {
        Some(b) => (Some(b.x), Some(b.y), Some(b.width), Some(b.height)),
        None => (None, None, None, None),
    };

    conn.execute(
        "INSERT INTO food_stickers (
            id, meal_id, name, price, calories, category, sticker_image_path,
            bbox_x, bbox_y, bbox_width, bbox_height,
            emoji, is_favorite, note, created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 0, ?13, ?14, ?15)",
        params![
            s.id,
            meal_id,
            s.name,
            s.price,
            s.calories,
            category_to_db(&s.category),
            stk_path,
            bx,
            by,
            bw,
            bh,
            s.emoji,
            s.note,
            ts,
            ts,
        ],
    )
    .map_err(|e| format!("Gagal menambah stiker: {e}"))?;

    Ok(StickerView {
        id: s.id,
        meal_id: meal_id.to_string(),
        name: s.name,
        price: s.price,
        calories: s.calories,
        category: s.category,
        sticker_image_path: stk_path,
        cutout_url: s.cutout_url,
        bbox: s.bbox,
        emoji: s.emoji,
        is_favorite: false,
        note: s.note,
        created_at: ts.clone(),
        updated_at: ts,
    })
}

pub fn update_sticker(conn: &Connection, payload: UpdateStickerPayload) -> Result<(), String> {
    let ts = now_iso_stub();
    let fav = if payload.is_favorite.unwrap_or(false) {
        1
    } else {
        0
    };
    conn.execute(
        "UPDATE food_stickers
         SET name = ?1, price = ?2, calories = ?3, category = ?4,
             emoji = ?5, note = ?6, is_favorite = ?7, updated_at = ?8
         WHERE id = ?9 AND meal_id = ?10",
        params![
            payload.name,
            payload.price,
            payload.calories,
            category_to_db(&payload.category),
            payload.emoji,
            payload.note,
            fav,
            ts,
            payload.id,
            payload.meal_id,
        ],
    )
    .map_err(|e| format!("Gagal memperbarui stiker: {e}"))?;
    Ok(())
}

pub fn delete_sticker(conn: &Connection, sticker_id: &str) -> Result<(), String> {
    let stk_path: Option<String> = conn
        .query_row(
            "SELECT sticker_image_path FROM food_stickers WHERE id = ?1",
            params![sticker_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(|e| format!("Gagal mencari stiker: {e}"))?
        .flatten();

    conn.execute("DELETE FROM food_stickers WHERE id = ?1", params![sticker_id])
        .map_err(|e| format!("Gagal menghapus stiker: {e}"))?;

    if let Some(p) = stk_path {
        let _ = fs::remove_file(p);
    }
    Ok(())
}

pub fn get_app_settings(conn: &Connection) -> Result<AppSettings, String> {
    let row = conn
        .query_row(
            "SELECT daily_budget, daily_calorie_target, currency, auto_remove_bg
             FROM app_settings WHERE id = 1",
            [],
            |row| {
                let auto_rm: i32 = row.get(3)?;
                Ok(AppSettings {
                    daily_budget: row.get(0)?,
                    daily_calorie_target: row.get(1)?,
                    currency: row.get(2)?,
                    auto_remove_bg: auto_rm != 0,
                })
            },
        )
        .optional()
        .map_err(|e| format!("Gagal membaca settings: {e}"))?;

    Ok(row.unwrap_or_default())
}

pub fn update_app_settings(conn: &Connection, settings: AppSettings) -> Result<(), String> {
    let auto_rm = if settings.auto_remove_bg { 1 } else { 0 };
    conn.execute(
        "UPDATE app_settings
         SET daily_budget = ?1, daily_calorie_target = ?2,
             currency = ?3, auto_remove_bg = ?4
         WHERE id = 1",
        params![
            settings.daily_budget,
            settings.daily_calorie_target,
            settings.currency,
            auto_rm,
        ],
    )
    .map_err(|e| format!("Gagal menyimpan settings: {e}"))?;
    Ok(())
}

pub fn update_meal(
    conn: &mut Connection,
    photos_dir: &Path,
    payload: NewMealPayload,
) -> Result<MealView, String> {
    let ts = now_iso_stub();

    let tx = conn
        .transaction()
        .map_err(|e| format!("Gagal memulai transaksi update: {e}"))?;

    tx.execute(
        "UPDATE meals
         SET date = ?1, time = ?2, meal_type = ?3, title = ?4,
             location = ?5, mood = ?6, note = ?7, updated_at = ?8
         WHERE id = ?9",
        params![
            payload.date,
            payload.time,
            meal_type_to_db(&payload.meal_type),
            payload.title,
            payload.location,
            payload.mood.as_deref().and_then(mood_to_db),
            payload.note,
            ts,
            payload.id,
        ],
    )
    .map_err(|e| format!("Gagal memperbarui meal: {e}"))?;

    // Collect existing sticker IDs & image paths so we can keep/delete cleanly
    let mut existing_paths: std::collections::HashMap<String, Option<String>> =
        std::collections::HashMap::new();
    {
        let mut stmt = tx
            .prepare("SELECT id, sticker_image_path FROM food_stickers WHERE meal_id = ?1")
            .map_err(|e| format!("Gagal query stiker lama: {e}"))?;
        let rows = stmt
            .query_map(params![payload.id], |row| {
                Ok((row.get::<_, String>(0)?, row.get::<_, Option<String>>(1)?))
            })
            .map_err(|e| format!("Gagal baca stiker lama: {e}"))?;
        for r in rows.flatten() {
            existing_paths.insert(r.0, r.1);
        }
    }

    let kept_ids: std::collections::HashSet<String> =
        payload.stickers.iter().map(|s| s.id.clone()).collect();

    // Remove deleted stickers
    let mut removed_files = Vec::new();
    for (old_id, old_path) in &existing_paths {
        if !kept_ids.contains(old_id) {
            tx.execute("DELETE FROM food_stickers WHERE id = ?1", params![old_id])
                .map_err(|e| format!("Gagal menghapus stiker: {e}"))?;
            if let Some(p) = old_path {
                removed_files.push(p.clone());
            }
        }
    }

    // Upsert remaining / new stickers
    for s in &payload.stickers {
        let (bx, by, bw, bh) = match &s.bbox {
            Some(b) => (Some(b.x), Some(b.y), Some(b.width), Some(b.height)),
            None => (None, None, None, None),
        };

        if existing_paths.contains_key(&s.id) {
            // If user re-cropped (provided a new data URL), overwrite sticker image file
            let new_path = if let Some(url) = s.cutout_url.as_deref() {
                if url.starts_with("data:") {
                    save_data_url_to_file(photos_dir, &format!("stk_{}", s.id), url)
                } else {
                    existing_paths.get(&s.id).cloned().flatten()
                }
            } else {
                existing_paths.get(&s.id).cloned().flatten()
            };

            tx.execute(
                "UPDATE food_stickers
                 SET name = ?1, price = ?2, calories = ?3, category = ?4,
                     sticker_image_path = ?5, bbox_x = ?6, bbox_y = ?7,
                     bbox_width = ?8, bbox_height = ?9, emoji = ?10, note = ?11, updated_at = ?12
                 WHERE id = ?13 AND meal_id = ?14",
                params![
                    s.name,
                    s.price,
                    s.calories,
                    category_to_db(&s.category),
                    new_path,
                    bx,
                    by,
                    bw,
                    bh,
                    s.emoji,
                    s.note,
                    ts,
                    s.id,
                    payload.id,
                ],
            )
            .map_err(|e| format!("Gagal update stiker: {e}"))?;
        } else {
            let stk_path = s
                .cutout_url
                .as_deref()
                .and_then(|url| save_data_url_to_file(photos_dir, &format!("stk_{}", s.id), url));

            tx.execute(
                "INSERT INTO food_stickers (
                    id, meal_id, name, price, calories, category, sticker_image_path,
                    bbox_x, bbox_y, bbox_width, bbox_height,
                    emoji, is_favorite, note, created_at, updated_at
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 0, ?13, ?14, ?15)",
                params![
                    s.id,
                    payload.id,
                    s.name,
                    s.price,
                    s.calories,
                    category_to_db(&s.category),
                    stk_path,
                    bx,
                    by,
                    bw,
                    bh,
                    s.emoji,
                    s.note,
                    ts,
                    ts,
                ],
            )
            .map_err(|e| format!("Gagal insert stiker baru: {e}"))?;
        }
    }

    tx.commit()
        .map_err(|e| format!("Gagal commit update meal: {e}"))?;

    for p in removed_files {
        let _ = fs::remove_file(p);
    }

    // Re-read the updated meal cleanly from DB
    let all = get_all_meals(conn)?;
    all.into_iter()
        .find(|m| m.id == payload.id)
        .ok_or_else(|| "Meal tidak ditemukan setelah update".to_string())
}
