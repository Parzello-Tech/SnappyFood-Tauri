export type MealType =
  | "Sarapan"
  | "Makan Siang"
  | "Makan Malam"
  | "Camilan"
  | "Dessert"
  | "Minuman"
  | "Coffeeshop"
  | "Restoran"
  | "Jajan Malam"

export type FoodCategory =
  | "Makanan Utama"
  | "Minuman"
  | "Camilan"
  | "Dessert"
  | "Buah"

export type MealMood = "Enak banget" | "Bikin nagih" | "Lumayan" | "Biasa aja"

/** Koordinat crop relatif (0.0 - 1.0) dari foto asli untuk fitur re-crop */
export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

/** Satu objek makanan hasil crop & hapus background (stiker) */
export interface FoodSticker {
  id: string
  /** Relasi ke MealLog (diisi saat disimpan ke DB) */
  mealId?: string
  name: string
  price: number
  calories?: number
  category: FoodCategory
  emoji: string
  note?: string
  /** Preview URL / data URL gambar stiker (frontend) */
  cutoutUrl?: string
  /** Path file PNG stiker transparan di AppData (backend Rust/SQLite) */
  stickerImagePath?: string
  /** Area crop objek pada foto asli */
  bbox?: BoundingBox
  isFavorite?: boolean
  /** Subtle pastel tint behind sticker badge */
  tintClass?: string
  createdAt?: string
  updatedAt?: string
}

/** Satu sesi / catatan foto makan */
export interface MealLog {
  id: string
  /** ISO date YYYY-MM-DD */
  date: string
  /** Format jam HH:mm */
  time: string
  mealType: MealType
  title: string
  location?: string
  mood?: MealMood
  note?: string
  /** Preview URL / data URL foto asli (frontend) */
  photoOriginalUrl?: string
  /** Path file foto asli di AppData (backend Rust/SQLite) */
  originalPhotoPath?: string
  /** Fallback gradient when no photo uploaded yet */
  photoAccent?: string
  stickers: FoodSticker[]
  createdAt?: string
  updatedAt?: string
}

/** Preferensi & target harian */
export interface AppSettings {
  dailyBudget: number
  dailyCalorieTarget: number
  currency: "IDR"
  autoRemoveBg: boolean
}

/** Ringkasan harian untuk statistik & grafik */
export interface DailySummary {
  date: string
  totalSpend: number
  totalStickers: number
  totalMeals: number
  totalCalories: number
}

export interface DailyChartPoint {
  date: string
  label: string
  spend: number
  stickers: number
  calories: number
}
