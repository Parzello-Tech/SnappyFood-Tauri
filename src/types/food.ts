export type MealType = "Sarapan" | "Makan Siang" | "Camilan" | "Makan Malam"

export type FoodCategory =
  | "Makanan Utama"
  | "Minuman"
  | "Camilan"
  | "Dessert"
  | "Buah"

export interface FoodSticker {
  id: string
  name: string
  price: number
  calories?: number
  category: FoodCategory
  emoji: string
  note?: string
  /** Optional cropped sticker image data URL or path */
  cutoutUrl?: string
  /** Subtle pastel tint behind sticker badge */
  tintClass?: string
}

export interface MealLog {
  id: string
  /** ISO date YYYY-MM-DD */
  date: string
  time: string
  mealType: MealType
  title: string
  location?: string
  mood?: "Enak banget" | "Bikin nagih" | "Lumayan" | "Biasa aja"
  /** Optional original photo data URL */
  photoOriginalUrl?: string
  /** Fallback gradient when no photo uploaded yet */
  photoAccent?: string
  stickers: FoodSticker[]
}

export interface DailyChartPoint {
  date: string
  label: string
  spend: number
  stickers: number
  calories: number
}
