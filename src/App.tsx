import * as React from "react"
import { toast } from "sonner"

import { AppSidebar } from "@/components/app-sidebar"
import { MobileBottomBar } from "@/components/mobile-bottom-bar"
import { SiteHeader } from "@/components/site-header"
import { CaptureFab } from "@/components/snappy/capture-fab"
import { CaptureFlowOverlay } from "@/components/snappy/capture-flow-overlay"
import { FoodStatsCards } from "@/components/snappy/food-stats-cards"
import { MealDetailOverlay } from "@/components/snappy/meal-detail-overlay"
import { MealStickerFeed } from "@/components/snappy/meal-sticker-feed"
import { MealStories } from "@/components/snappy/meal-stories"
import { StickerDetailDrawer } from "@/components/snappy/sticker-detail-drawer"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  CATEGORY_EMOJI,
  CATEGORY_TINT,
  getTodayIso,
} from "@/data/food-data"
import { foodDb } from "@/services/food-db"
import { useRootBackGuard } from "@/hooks/use-back-history"
import type { AppSettings, FoodSticker, MealLog } from "@/types/food"

function App() {
  const [activeNav, setActiveNav] = React.useState("Hari Ini")
  const [navHistory, setNavHistory] = React.useState<string[]>([])
  const lastBackPressRef = React.useRef(0)

  function handleSelectNav(next: string) {
    if (next === activeNav) return
    setNavHistory((prev) => [...prev, activeNav])
    setActiveNav(next)
  }

  // Root Android Back handler: walk tab history back to "Hari Ini",
  // and require double-back within 2s to exit from the home screen.
  useRootBackGuard(() => {
    if (navHistory.length > 0) {
      const prevTab = navHistory[navHistory.length - 1]
      setNavHistory((prev) => prev.slice(0, -1))
      setActiveNav(prevTab)
      return true
    }
    if (activeNav !== "Hari Ini") {
      setActiveNav("Hari Ini")
      return true
    }
    const now = Date.now()
    if (now - lastBackPressRef.current < 2000) {
      return false // allow exit
    }
    lastBackPressRef.current = now
    toast("Tekan kembali sekali lagi untuk keluar")
    return true
  })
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

  // Meal detail overlay state
  const [selectedMealId, setSelectedMealId] = React.useState<string | null>(null)
  const selectedMeal = React.useMemo(
    () => meals.find((m) => m.id === selectedMealId) ?? null,
    [meals, selectedMealId]
  )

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

  async function handleSaveNewMeal(newMeal: MealLog) {
    try {
      const saved = await foodDb.createMeal(newMeal)
      setMeals((prev) => [saved, ...prev])
      toast.success(`${saved.stickers.length} stiker tersimpan`)
    } catch (err) {
      toast.error(`Gagal menyimpan: ${String(err)}`)
    }
  }

  async function handleUpdateMeal(updatedMeal: MealLog) {
    try {
      const saved = await foodDb.updateMeal(updatedMeal)
      setMeals((prev) =>
        prev.map((m) => (m.id === saved.id ? saved : m))
      )
      toast.success("Perubahan tersimpan")
    } catch (err) {
      toast.error(`Gagal memperbarui: ${String(err)}`)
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
              <div className="flex flex-col gap-4 px-3 py-3 pb-[calc(9.5rem+env(safe-area-inset-bottom))] sm:gap-5 sm:px-4 md:px-6 md:py-5 md:pb-24">
                <MealStories
                  meals={meals}
                  onAddNew={() => setCaptureOpen(true)}
                  onSelectMeal={(meal) => setSelectedMealId(meal.id)}
                />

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
                    onSelectMeal={(meal) => setSelectedMealId(meal.id)}
                    onSelectSticker={handleOpenEditSticker}
                    onAddStickerToMeal={handleOpenAddSticker}
                    onDeleteMeal={handleDeleteMeal}
                    onOpenCapture={() => setCaptureOpen(true)}
                  />
                )}
              </div>
            </div>
          </div>
        </SidebarInset>

        <CaptureFab onClick={() => setCaptureOpen(true)} />
        <MobileBottomBar activeItem={activeNav} onSelect={handleSelectNav} />
      </SidebarProvider>

      <CaptureFlowOverlay
        open={captureOpen}
        onOpenChange={setCaptureOpen}
        onSaveMeal={handleSaveNewMeal}
      />

      <MealDetailOverlay
        meal={selectedMeal}
        open={Boolean(selectedMeal)}
        onOpenChange={(open) => {
          if (!open) setSelectedMealId(null)
        }}
        onSave={handleUpdateMeal}
        onDelete={handleDeleteMeal}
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
