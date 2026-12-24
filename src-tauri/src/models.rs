use serde::{Deserialize, Serialize};

/// Waktu / kategori momen makan harian
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum MealType {
    Sarapan,
    MakanSiang,
    MakanMalam,
    Camilan,
    Dessert,
    Minuman,
    Coffeeshop,
    Restoran,
    JajanMalam,
}

/// Kategori objek makanan pada stiker
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum FoodCategory {
    MakananUtama,
    Minuman,
    Camilan,
    Dessert,
    Buah,
}

/// Mood / rating singkat untuk momen makan
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum MealMood {
    EnakBanget,
    BikinNagih,
    Lumayan,
    BiasaAja,
}

/// Koordinat crop objek makanan pada foto asli (relatif 0.0 - 1.0)
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BoundingBox {
    pub x: f32,
    pub y: f32,
    pub width: f32,
    pub height: f32,
}

/// Satu objek makanan hasil crop & hapus background (stiker)
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FoodSticker {
    pub id: String,
    pub meal_id: String,
    pub name: String,
    /// Harga dalam satuan Rupiah (integer)
    pub price: i64,
    pub calories: Option<i32>,
    pub category: FoodCategory,
    /// Path file PNG stiker (background transparan) di AppData
    pub sticker_image_path: Option<String>,
    /// Area crop pada foto asli (opsional, untuk fitur re-crop)
    pub bbox: Option<BoundingBox>,
    pub emoji: String,
    pub is_favorite: bool,
    pub note: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Satu sesi / catatan foto makan
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MealRecord {
    pub id: String,
    /// Format tanggal YYYY-MM-DD
    pub date: String,
    /// Format jam HH:mm
    pub time: String,
    pub meal_type: MealType,
    pub title: String,
    pub location: Option<String>,
    pub mood: Option<MealMood>,
    /// Path file foto asli (tidak ter-crop) di AppData
    pub original_photo_path: Option<String>,
    pub note: Option<String>,
    pub stickers: Vec<FoodSticker>,
    pub created_at: String,
    pub updated_at: String,
}

/// Target harian & preferensi aplikasi
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub daily_budget: i64,
    pub daily_calorie_target: i32,
    pub currency: String,
    pub auto_remove_bg: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            daily_budget: 120_000,
            daily_calorie_target: 2_100,
            currency: "IDR".to_string(),
            auto_remove_bg: true,
        }
    }
}

/// Ringkasan statistik harian untuk kartu dashboard & grafik
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailySummary {
    pub date: String,
    pub total_spend: i64,
    pub total_stickers: usize,
    pub total_meals: usize,
    pub total_calories: i32,
}
