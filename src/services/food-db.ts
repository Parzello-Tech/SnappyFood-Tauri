import { invoke } from "@tauri-apps/api/core"

import { CATEGORY_TINT, INITIAL_MEAL_LOGS } from "@/data/food-data"
import type { AppSettings, FoodCategory, FoodSticker, MealLog } from "@/types/food"

const STORAGE_KEY = "snappy-food:meals:v1"

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window
}

function withStickerTint(sticker: FoodSticker): FoodSticker {
  if (sticker.tintClass) return sticker
  return {
    ...sticker,
    tintClass: CATEGORY_TINT[sticker.category as FoodCategory] ?? CATEGORY_TINT["Makanan Utama"],
  }
}

function withMealDefaults(meal: MealLog): MealLog {
  return {
    ...meal,
    photoAccent:
      meal.photoAccent ??
      "from-amber-200/70 via-orange-100/60 to-yellow-50/80 dark:from-amber-950/60 dark:via-orange-950/40 dark:to-background",
    stickers: meal.stickers.map(withStickerTint),
  }
}

function loadLocalFallback(): MealLog[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_MEAL_LOGS
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 0) return parsed
    return INITIAL_MEAL_LOGS
  } catch {
    return INITIAL_MEAL_LOGS
  }
}

function saveLocalFallback(meals: MealLog[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meals))
  } catch {
    // ignore quota errors
  }
}

export const foodDb = {
  isSqliteActive(): boolean {
    return isTauriRuntime()
  },

  async getMeals(): Promise<MealLog[]> {
    if (!isTauriRuntime()) {
      return loadLocalFallback()
    }
    const rows = await invoke<MealLog[]>("get_meals")
    return rows.map(withMealDefaults)
  },

  async createMeal(meal: MealLog): Promise<MealLog> {
    if (!isTauriRuntime()) {
      const current = loadLocalFallback()
      const next = [meal, ...current]
      saveLocalFallback(next)
      return meal
    }
    const created = await invoke<MealLog>("create_meal", {
      payload: {
        id: meal.id,
        date: meal.date,
        time: meal.time,
        mealType: meal.mealType,
        title: meal.title,
        location: meal.location ?? null,
        mood: meal.mood ?? null,
        note: meal.note ?? null,
        photoOriginalUrl: meal.photoOriginalUrl ?? null,
        stickers: meal.stickers.map((s) => ({
          id: s.id,
          name: s.name,
          price: s.price,
          calories: s.calories ?? null,
          category: s.category,
          emoji: s.emoji,
          note: s.note ?? null,
          cutoutUrl: s.cutoutUrl ?? null,
          bbox: s.bbox ?? null,
        })),
      },
    })
    return withMealDefaults(created)
  },

  async updateMeal(meal: MealLog): Promise<MealLog> {
    if (!isTauriRuntime()) {
      const current = loadLocalFallback()
      saveLocalFallback(
        current.map((m) => (m.id === meal.id ? meal : m))
      )
      return meal
    }
    const updated = await invoke<MealLog>("update_meal", {
      payload: {
        id: meal.id,
        date: meal.date,
        time: meal.time,
        mealType: meal.mealType,
        title: meal.title,
        location: meal.location ?? null,
        mood: meal.mood ?? null,
        note: meal.note ?? null,
        photoOriginalUrl: meal.photoOriginalUrl ?? null,
        stickers: meal.stickers.map((s) => ({
          id: s.id,
          name: s.name,
          price: s.price,
          calories: s.calories ?? null,
          category: s.category,
          emoji: s.emoji,
          note: s.note ?? null,
          cutoutUrl: s.cutoutUrl ?? null,
          bbox: s.bbox ?? null,
        })),
      },
    })
    return withMealDefaults(updated)
  },

  async deleteMeal(mealId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const current = loadLocalFallback()
      saveLocalFallback(current.filter((m) => m.id !== mealId))
      return
    }
    await invoke("delete_meal", { mealId })
  },

  async addSticker(mealId: string, sticker: FoodSticker): Promise<FoodSticker> {
    if (!isTauriRuntime()) {
      const current = loadLocalFallback()
      saveLocalFallback(
        current.map((m) =>
          m.id === mealId ? { ...m, stickers: [...m.stickers, sticker] } : m
        )
      )
      return sticker
    }
    const created = await invoke<FoodSticker>("add_sticker", {
      mealId,
      payload: {
        id: sticker.id,
        name: sticker.name,
        price: sticker.price,
        calories: sticker.calories ?? null,
        category: sticker.category,
        emoji: sticker.emoji,
        note: sticker.note ?? null,
        cutoutUrl: sticker.cutoutUrl ?? null,
        bbox: sticker.bbox ?? null,
      },
    })
    return withStickerTint(created)
  },

  async updateSticker(mealId: string, sticker: FoodSticker): Promise<void> {
    if (!isTauriRuntime()) {
      const current = loadLocalFallback()
      saveLocalFallback(
        current.map((m) =>
          m.id === mealId
            ? {
                ...m,
                stickers: m.stickers.map((s) =>
                  s.id === sticker.id ? sticker : s
                ),
              }
            : m
        )
      )
      return
    }
    await invoke("update_sticker", {
      payload: {
        id: sticker.id,
        mealId,
        name: sticker.name,
        price: sticker.price,
        calories: sticker.calories ?? null,
        category: sticker.category,
        emoji: sticker.emoji,
        note: sticker.note ?? null,
        isFavorite: sticker.isFavorite ?? false,
      },
    })
  },

  async deleteSticker(mealId: string, stickerId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const current = loadLocalFallback()
      saveLocalFallback(
        current.map((m) =>
          m.id === mealId
            ? { ...m, stickers: m.stickers.filter((s) => s.id !== stickerId) }
            : m
        )
      )
      return
    }
    await invoke("delete_sticker", { stickerId })
  },

  async getSettings(): Promise<AppSettings> {
    if (!isTauriRuntime()) {
      return {
        dailyBudget: 120000,
        dailyCalorieTarget: 2100,
        currency: "IDR",
        autoRemoveBg: true,
      }
    }
    return invoke<AppSettings>("get_app_settings")
  },

  async updateSettings(settings: AppSettings): Promise<void> {
    if (!isTauriRuntime()) return
    await invoke("update_app_settings", { settings })
  },
}
