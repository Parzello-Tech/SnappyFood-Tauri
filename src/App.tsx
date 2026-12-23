import * as React from "react"
import { toast } from "sonner"

import { AppSidebar } from "@/components/app-sidebar"
import { MobileBottomBar } from "@/components/mobile-bottom-bar"
import { SiteHeader } from "@/components/site-header"
import { CaptureFab } from "@/components/snappy/capture-fab"
import { CaptureFlowOverlay } from "@/components/snappy/capture-flow-overlay"
import { FoodSpendingChart } from "@/components/snappy/food-spending-chart"
import { FoodStatsCards } from "@/components/snappy/food-stats-cards"
import { MealStickerFeed } from "@/components/snappy/meal-sticker-feed"
import { StickerDetailDrawer } from "@/components/snappy/sticker-detail-drawer"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  CATEGORY_EMOJI,
  CATEGORY_TINT,
  getTodayIso,
  WEEKLY_HISTORY_DATA,
} from "@/data/food-data"
import { foodDb } from "@/services/food-db"
import type { AppSettings, FoodSticker, MealLog } from "@/types/food"

function App() {
  const [activeNav, setActiveNav] = React.useState("Hari Ini")
  const [meals, setMeals] = React.useState<MealLog[]>([])
  const [settings, setSettings] = React.useState<AppSettings>({
    dailyBudget: 120000,
    dailyCalorieTarget: 2100,
    currency: "IDR",
    autoRemoveBg: true,
  })
  const [loading, setLoading] = React.useState(true)

  // Quick capture overlay state
  const [captureOpen, setCaptureOpen] = React.useState(false)

  // Sticker edit/add drawer state
  const [stickerDrawerOpen, setStickerDrawerOpen] = React.useState(false)
  const [editingMealId, setEditingMealId] = React.useState<string | null>(null)
  const [editingSticker, setEditingSticker] = React.useState<FoodSticker | null>(
    null
  )
  const [isNewSticker, setIsNewSticker] = React.useState(false)

  // Initial load from SQLite (with localStorage fallback in plain browser)
  React.useEffect(() => {
    let active = true
    async function load() {
      try {
        const [loadedMeals, loadedSettings] = await Promise.all([
          foodDb.getMeals(),
          foodDb.getSettings(),
        ])
        if (!active) return
        setMeals(loadedMeals)
        setSettings(loadedSettings)
      } catch (err) {
        toast.error(`Gagal memuat data: ${String(err)}`)
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  const today = getTodayIso()
  const todayMeals = React.useMemo(
    () => meals.filter((m) => m.date === today),
    [meals, today]
  )

  const todaySpend = React.useMemo(
    () =>
      todayMeals.reduce(
        (sum, m) => sum + m.stickers.reduce((s, stk) => s + stk.price, 0),
        0
      ),
    [todayMeals]
  )

  const todayStickers = React.useMemo(
    () => todayMeals.reduce((sum, m) => sum + m.stickers.length, 0),
    [todayMeals]
  )

  const todayCalories = React.useMemo(
    () =>
      todayMeals.reduce(
        (sum, m) =>
          sum + m.stickers.reduce((s, stk) => s + (stk.calories ?? 0), 0),
        0
      ),
    [todayMeals]
  )

  const streakDays = React.useMemo(() => {
    const uniqueDates = new Set(meals.map((m) => m.date))
    return uniqueDates.size
  }, [meals])

  const chartData = React.useMemo(() => {
    const byDate = new Map<string, { spend: number; stickers: number; calories: number }>()
    for (const meal of meals) {
      const prev = byDate.get(meal.date) ?? { spend: 0, stickers: 0, calories: 0 }
      prev.spend += meal.stickers.reduce((s, stk) => s + stk.price, 0)
      prev.stickers += meal.stickers.length
      prev.calories += meal.stickers.reduce((s, stk) => s + (stk.calories ?? 0), 0)
      byDate.set(meal.date, prev)
    }

    return WEEKLY_HISTORY_DATA.map((pt, idx) => {
      if (idx === WEEKLY_HISTORY_DATA.length - 1) {
        return {
          ...pt,
          spend: todaySpend,
          stickers: todayStickers,
          calories: todayCalories,
        }
      }
      const real = byDate.get(pt.date)
      return real ? { ...pt, ...real } : pt
    })
  }, [meals, todaySpend, todayStickers, todayCalories])

  async function handleSaveNewMeal(newMeal: MealLog) {
    try {
      const saved = await foodDb.createMeal(newMeal)
      setMeals((prev) => [saved, ...prev])
      toast.success(`${saved.stickers.length} stiker tersimpan`)
    } catch (err) {
      toast.error(`Gagal menyimpan: ${String(err)}`)
    }
  }

  async function handleDeleteMeal(mealId: string) {
    try {
      await foodDb.deleteMeal(mealId)
      setMeals((prev) => prev.filter((m) => m.id !== mealId))
      toast("Catatan dihapus")
    } catch (err) {
      toast.error(`Gagal menghapus: ${String(err)}`)
    }
  }

  function handleOpenEditSticker(mealId: string, sticker: FoodSticker) {
    setEditingMealId(mealId)
    setEditingSticker(sticker)
    setIsNewSticker(false)
    setStickerDrawerOpen(true)
  }

  function handleOpenAddSticker(mealId: string) {
    setEditingMealId(mealId)
    setEditingSticker({
      id: `stk-${Date.now()}`,
      mealId,
      name: "",
      price: 0,
      category: "Camilan",
      emoji: CATEGORY_EMOJI.Camilan,
      tintClass: CATEGORY_TINT.Camilan,
    })
    setIsNewSticker(true)
    setStickerDrawerOpen(true)
  }

  async function handleSaveSticker(mealId: string, updated: FoodSticker) {
    try {
      if (isNewSticker) {
        const created = await foodDb.addSticker(mealId, updated)
        setMeals((prev) =>
          prev.map((meal) =>
            meal.id === mealId
              ? { ...meal, stickers: [...meal.stickers, created] }
              : meal
          )
        )
        toast.success("Stiker ditambahkan")
      } else {
        await foodDb.updateSticker(mealId, updated)
        setMeals((prev) =>
          prev.map((meal) =>
            meal.id === mealId
              ? {
                  ...meal,
                  stickers: meal.stickers.map((s) =>
                    s.id === updated.id ? updated : s
                  ),
                }
              : meal
          )
        )
        toast.success("Stiker diperbarui")
      }
    } catch (err) {
      toast.error(`Gagal menyimpan stiker: ${String(err)}`)
    }
  }

  async function handleDeleteSticker(mealId: string, stickerId: string) {
    try {
      await foodDb.deleteSticker(mealId, stickerId)
      setMeals((prev) =>
        prev.map((meal) =>
          meal.id === mealId
            ? {
                ...meal,
                stickers: meal.stickers.filter((s) => s.id !== stickerId),
              }
            : meal
        )
      )
      toast("Stiker dihapus")
    } catch (err) {
      toast.error(`Gagal menghapus stiker: ${String(err)}`)
    }
  }

  return (
    <TooltipProvider>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 68)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as React.CSSProperties
        }
      >
        <AppSidebar variant="inset" />
        <SidebarInset className="overflow-x-clip">
          <SiteHeader title={activeNav} />

          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col">
              <div className="flex flex-col gap-5 px-3 py-4 pb-[calc(9.5rem+env(safe-area-inset-bottom))] sm:gap-6 sm:px-4 md:px-6 md:py-6 md:pb-24">
                <FoodStatsCards
                  todaySpend={todaySpend}
                  dailyBudget={settings.dailyBudget}
                  todayStickers={todayStickers}
                  todayMeals={todayMeals.length}
                  todayCalories={todayCalories}
                  streakDays={streakDays}
                />

                {loading ? (
                  <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                    Memuat data...
                  </div>
                ) : (
                  <MealStickerFeed
                    meals={meals}
                    onSelectSticker={handleOpenEditSticker}
                    onAddStickerToMeal={handleOpenAddSticker}
                    onDeleteMeal={handleDeleteMeal}
                    onOpenCapture={() => setCaptureOpen(true)}
                  />
                )}

                <FoodSpendingChart data={chartData} />
              </div>
            </div>
          </div>
        </SidebarInset>

        <CaptureFab onClick={() => setCaptureOpen(true)} />
        <MobileBottomBar activeItem={activeNav} onSelect={setActiveNav} />
      </SidebarProvider>

      <CaptureFlowOverlay
        open={captureOpen}
        onOpenChange={setCaptureOpen}
        onSaveMeal={handleSaveNewMeal}
      />

      <StickerDetailDrawer
        open={stickerDrawerOpen}
        onOpenChange={setStickerDrawerOpen}
        mealId={editingMealId}
        sticker={editingSticker}
        isNew={isNewSticker}
        onSave={handleSaveSticker}
        onDelete={handleDeleteSticker}
      />

      <Toaster position="top-center" />
    </TooltipProvider>
  )
}

export default App
