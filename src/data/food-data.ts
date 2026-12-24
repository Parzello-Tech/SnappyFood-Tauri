import type { DailyChartPoint, FoodCategory, MealLog, MealType } from "@/types/food"

export const MEAL_TYPES: MealType[] = [
  // Waktu makan utama
  "Sarapan",
  "Makan Siang",
  "Makan Malam",
  // Ringan & minuman
  "Camilan",
  "Dessert",
  "Minuman",
  // Tempat & suasana
  "Coffeeshop",
  "Restoran",
  "Jajan Malam",
]

export const FOOD_CATEGORIES: FoodCategory[] = [
  "Makanan Utama",
  "Minuman",
  "Camilan",
  "Dessert",
  "Buah",
]

export const CATEGORY_EMOJI: Record<FoodCategory, string> = {
  "Makanan Utama": "🍱",
  Minuman: "🧋",
  Camilan: "🥟",
  Dessert: "🍰",
  Buah: "🍉",
}

export const CATEGORY_TINT: Record<FoodCategory, string> = {
  "Makanan Utama": "bg-amber-50 dark:bg-amber-950/40",
  Minuman: "bg-sky-50 dark:bg-sky-950/40",
  Camilan: "bg-orange-50 dark:bg-orange-950/40",
  Dessert: "bg-pink-50 dark:bg-pink-950/40",
  Buah: "bg-emerald-50 dark:bg-emerald-950/40",
}

export function getTodayIso() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatRupiahCompact(amount: number) {
  if (amount >= 1000) {
    return `${Math.round(amount / 1000)}rb`
  }
  return `${amount}`
}

const today = getTodayIso()

export const INITIAL_MEAL_LOGS: MealLog[] = [
  {
    id: "meal-1",
    date: today,
    time: "08:15",
    mealType: "Sarapan",
    title: "Sarapan Pagi Cepat",
    location: "Warkop Dekat Kos",
    mood: "Enak banget",
    photoAccent: "from-amber-200/70 via-orange-100/60 to-yellow-50/80 dark:from-amber-950/60 dark:via-orange-950/40 dark:to-background",
    stickers: [
      {
        id: "stk-101",
        name: "Nasi Uduk Komplit",
        price: 15000,
        calories: 480,
        category: "Makanan Utama",
        emoji: "🍚",
        note: "Pakai sambal kacang ekstra",
        tintClass: CATEGORY_TINT["Makanan Utama"],
      },
      {
        id: "stk-102",
        name: "Telur Balado",
        price: 5000,
        calories: 140,
        category: "Camilan",
        emoji: "🥚",
        tintClass: CATEGORY_TINT.Camilan,
      },
      {
        id: "stk-103",
        name: "Es Teh Manis",
        price: 5000,
        calories: 90,
        category: "Minuman",
        emoji: "🧋",
        tintClass: CATEGORY_TINT.Minuman,
      },
    ],
  },
  {
    id: "meal-2",
    date: today,
    time: "12:40",
    mealType: "Makan Siang",
    title: "Makan Siang Bareng Teman",
    location: "Ayam Geprek Mas Bro",
    mood: "Bikin nagih",
    photoAccent: "from-rose-200/70 via-orange-100/50 to-amber-50/70 dark:from-rose-950/50 dark:via-orange-950/40 dark:to-background",
    stickers: [
      {
        id: "stk-201",
        name: "Ayam Geprek Lv.3",
        price: 22000,
        calories: 620,
        category: "Makanan Utama",
        emoji: "🍗",
        note: "Sambal bawang mantap",
        tintClass: CATEGORY_TINT["Makanan Utama"],
      },
      {
        id: "stk-202",
        name: "Es Jeruk Peras",
        price: 8000,
        calories: 110,
        category: "Minuman",
        emoji: "🍊",
        tintClass: CATEGORY_TINT.Minuman,
      },
    ],
  },
  {
    id: "meal-3",
    date: today,
    time: "16:10",
    mealType: "Camilan",
    title: "Sore Santai",
    location: "Kopi Sudut",
    mood: "Lumayan",
    photoAccent: "from-emerald-200/60 via-teal-100/50 to-sky-50/70 dark:from-emerald-950/50 dark:via-teal-950/40 dark:to-background",
    stickers: [
      {
        id: "stk-301",
        name: "Kopi Susu Gula Aren",
        price: 18000,
        calories: 180,
        category: "Minuman",
        emoji: "☕",
        tintClass: CATEGORY_TINT.Minuman,
      },
      {
        id: "stk-302",
        name: "Croissant Butter",
        price: 20000,
        calories: 270,
        category: "Dessert",
        emoji: "🥐",
        note: "Hangat & renyah",
        tintClass: CATEGORY_TINT.Dessert,
      },
    ],
  },
]

export const WEEKLY_HISTORY_DATA: DailyChartPoint[] = [
  { date: "2026-12-18", label: "Kam", spend: 68000, stickers: 5, calories: 1650 },
  { date: "2026-12-19", label: "Jum", spend: 92000, stickers: 6, calories: 1980 },
  { date: "2026-12-20", label: "Sab", spend: 135000, stickers: 8, calories: 2240 },
  { date: "2026-12-21", label: "Min", spend: 110000, stickers: 7, calories: 2050 },
  { date: "2026-12-22", label: "Sen", spend: 74000, stickers: 5, calories: 1720 },
  { date: "2026-12-23", label: "Sel", spend: 84000, stickers: 6, calories: 1890 },
  { date: today, label: "Hari Ini", spend: 93000, stickers: 7, calories: 1890 },
]
