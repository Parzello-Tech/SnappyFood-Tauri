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
  INITIAL_MEAL_LOGS,
  WEEKLY_HISTORY_DATA,
} from "@/data/food-data"
import type { FoodSticker, MealLog } from "@/types/food"

const STORAGE_KEY = "snappy-food:meals:v1"

function loadMeals(): MealLog[] {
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

function App() {
  const [activeNav, setActiveNav] = React.useState("Hari Ini")
  const [meals, setMeals] = React.useState<MealLog[]>(loadMeals)

  // Quick capture drawer state
  const [captureOpen, setCaptureOpen] = React.useState(false)

  // Sticker edit/add drawer state
  const [stickerDrawerOpen, setStickerDrawerOpen] = React.useState(false)
  const [editingMealId, setEditingMealId] = React.useState<string | null>(null)
  const [editingSticker, setEditingSticker] = React.useState<FoodSticker | null>(
    null
  )
  const [isNewSticker, setIsNewSticker] = React.useState(false)

  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meals))
    } catch {
      // Ignore quota errors if very large base64 photos are saved
    }
  }, [meals])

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

  const chartData = React.useMemo(
    () =>
      WEEKLY_HISTORY_DATA.map((pt, idx) =>
        idx === WEEKLY_HISTORY_DATA.length - 1
          ? {
              ...pt,
              spend: todaySpend,
              stickers: todayStickers,
              calories: todayCalories,
            }
          : pt
      ),
    [todaySpend, todayStickers, todayCalories]
  )

  function handleSaveNewMeal(newMeal: MealLog) {
    setMeals((prev) => [newMeal, ...prev])
    toast.success(`${newMeal.stickers.length} stiker tersimpan`)
  }

  function handleDeleteMeal(mealId: string) {
    setMeals((prev) => prev.filter((m) => m.id !== mealId))
    toast("Catatan dihapus")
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
      name: "",
      price: 0,
      category: "Camilan",
      emoji: CATEGORY_EMOJI.Camilan,
      tintClass: CATEGORY_TINT.Camilan,
    })
    setIsNewSticker(true)
    setStickerDrawerOpen(true)
  }

  function handleSaveSticker(mealId: string, updated: FoodSticker) {
    setMeals((prev) =>
      prev.map((meal) => {
        if (meal.id !== mealId) return meal
        if (isNewSticker) {
          return { ...meal, stickers: [...meal.stickers, updated] }
        }
        return {
          ...meal,
          stickers: meal.stickers.map((s) =>
            s.id === updated.id ? updated : s
          ),
        }
      })
    )
    toast.success(isNewSticker ? "Stiker ditambahkan" : "Stiker diperbarui")
  }

  function handleDeleteSticker(mealId: string, stickerId: string) {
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
                  todayStickers={todayStickers}
                  todayMeals={todayMeals.length}
                  todayCalories={todayCalories}
                  streakDays={7}
                />

                <MealStickerFeed
                  meals={meals}
                  onSelectSticker={handleOpenEditSticker}
                  onAddStickerToMeal={handleOpenAddSticker}
                  onDeleteMeal={handleDeleteMeal}
                  onOpenCapture={() => setCaptureOpen(true)}
                />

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
