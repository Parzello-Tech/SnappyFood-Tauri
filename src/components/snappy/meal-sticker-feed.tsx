import * as React from "react"
import {
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from "@tabler/icons-react"

import { StickerChip } from "@/components/snappy/sticker-chip"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { formatRupiah, MEAL_TYPES } from "@/data/food-data"
import { cn } from "@/lib/utils"
import type { FoodSticker, MealLog, MealType } from "@/types/food"

interface MealStickerFeedProps {
  meals: MealLog[]
  onSelectMeal: (meal: MealLog) => void
  onSelectSticker: (mealId: string, sticker: FoodSticker) => void
  onAddStickerToMeal: (mealId: string) => void
  onDeleteMeal: (mealId: string) => void
  onOpenCapture: () => void
}

export function MealStickerFeed({
  meals,
  onSelectMeal,
  onSelectSticker,
  onAddStickerToMeal,
  onDeleteMeal,
  onOpenCapture,
}: MealStickerFeedProps) {
  const [filter, setFilter] = React.useState<"Semua" | MealType>("Semua")
  const [query, setQuery] = React.useState("")

  const normalizedQuery = query.trim().toLowerCase()

  const allStickers = React.useMemo(
    () =>
      meals.flatMap((meal) =>
        meal.stickers
          .filter(
            (sticker) =>
              !normalizedQuery ||
              sticker.name.toLowerCase().includes(normalizedQuery) ||
              sticker.category.toLowerCase().includes(normalizedQuery)
          )
          .map((sticker) => ({ mealId: meal.id, sticker }))
      ),
    [meals, normalizedQuery]
  )

  const filteredMeals = React.useMemo(() => {
    return meals.filter((m) => {
      if (filter !== "Semua" && m.mealType !== filter) return false
      if (!normalizedQuery) return true
      return (
        m.title.toLowerCase().includes(normalizedQuery) ||
        m.mealType.toLowerCase().includes(normalizedQuery) ||
        (m.location?.toLowerCase().includes(normalizedQuery) ?? false) ||
        m.stickers.some(
          (s) =>
            s.name.toLowerCase().includes(normalizedQuery) ||
            s.category.toLowerCase().includes(normalizedQuery)
        )
      )
    })
  }, [meals, filter, normalizedQuery])

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <IconSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari makanan, stiker, atau lokasi..."
          aria-label="Cari catatan makan"
          className="h-9 rounded-full bg-muted/40 pr-8 pl-9 text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian"
            className="absolute top-1/2 right-2.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <IconX className="size-3.5" />
          </button>
        )}
      </div>

      {/* Minimal Sticker Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-semibold">Stiker Hari Ini</h2>
          <span className="text-xs text-muted-foreground">
            {allStickers.length} item
          </span>
        </div>

        {allStickers.length === 0 ? (
          <Card className="border-dashed py-0">
            <CardContent className="flex items-center justify-between py-4 text-sm text-muted-foreground">
              <span>Belum ada stiker.</span>
              <Button size="sm" variant="outline" onClick={onOpenCapture}>
                <IconPlus className="size-4" />
                Foto
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="-mx-3 flex gap-2.5 overflow-x-auto px-3 pb-2 pt-0.5 sm:mx-0 sm:px-0">
            {allStickers.map(({ mealId, sticker }) => (
              <StickerChip
                key={sticker.id}
                sticker={sticker}
                size="sm"
                onClick={() => onSelectSticker(mealId, sticker)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Filter Pills */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Catatan Makan</h2>
          <span className="text-xs text-muted-foreground">
            {filteredMeals.length} foto
          </span>
        </div>

        <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
          {(["Semua", ...MEAL_TYPES] as const).map((tab) => {
            const active = filter === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                {tab}
              </button>
            )
          })}
        </div>
      </div>

      {/* Horizontal Meal Cards (clean standard Card, thumbnail left, content right) */}
      <div className="flex flex-col gap-3">
        {filteredMeals.length === 0 ? (
          <Card className="py-0">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Kosong
            </CardContent>
          </Card>
        ) : (
          filteredMeals.map((meal) => {
            const mealTotal = meal.stickers.reduce(
              (sum, s) => sum + s.price,
              0
            )
            const mealCalories = meal.stickers.reduce(
              (sum, s) => sum + (s.calories ?? 0),
              0
            )

            return (
              <Card
                key={meal.id}
                onClick={() => onSelectMeal(meal)}
                className="cursor-pointer overflow-hidden py-0 transition-colors hover:bg-accent/30 active:scale-[0.99]"
              >
                <div className="flex flex-row items-stretch">
                  {/* Left Thumbnail */}
                  <div
                    className={cn(
                      "relative flex w-24 shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br sm:w-32",
                      meal.photoAccent ??
                        "from-amber-100 to-orange-50 dark:from-amber-950/50 dark:to-card"
                    )}
                  >
                    {meal.photoOriginalUrl ? (
                      <img
                        src={meal.photoOriginalUrl}
                        alt={meal.title}
                        className="size-full object-cover"
                      />
                    ) : (
                      <span
                        className="text-4xl drop-shadow-sm select-none"
                        role="img"
                        aria-label={meal.title}
                      >
                        {meal.stickers[0]?.emoji ?? "🍽️"}
                      </span>
                    )}
                    <Badge
                      variant="secondary"
                      className="absolute bottom-1.5 left-1.5 bg-background/85 px-1.5 py-0 text-[10px] backdrop-blur-xs"
                    >
                      {meal.time}
                    </Badge>
                  </div>

                  {/* Right Info */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold leading-tight sm:text-base">
                          {meal.title}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {meal.mealType}
                          {meal.location ? ` · ${meal.location}` : ""}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                        aria-label={`Hapus ${meal.title}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          onDeleteMeal(meal.id)
                        }}
                      >
                        <IconTrash className="size-3.5" />
                      </Button>
                    </div>

                    {/* Compact Sticker Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {meal.stickers.map((sticker) => (
                        <button
                          key={sticker.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectSticker(meal.id, sticker)
                          }}
                          className="inline-flex items-center gap-1 rounded-full border bg-muted/50 px-2 py-0.5 text-[11px] font-medium transition-colors hover:bg-accent"
                        >
                          {sticker.cutoutUrl ? (
                            <img
                              src={sticker.cutoutUrl}
                              alt={sticker.name}
                              className="size-3.5 rounded-sm object-contain"
                            />
                          ) : (
                            <span>{sticker.emoji}</span>
                          )}
                          <span className="max-w-28 truncate">{sticker.name}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onAddStickerToMeal(meal.id)
                        }}
                        className="inline-flex items-center justify-center rounded-full border border-dashed px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label="Tambah stiker"
                      >
                        <IconPlus className="size-3" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground tabular-nums">
                        {mealCalories > 0 ? `${mealCalories} kkal` : `${meal.stickers.length} item`}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatRupiah(mealTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
