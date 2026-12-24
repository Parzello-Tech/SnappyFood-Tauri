import { IconPlus } from "@tabler/icons-react"

import { CATEGORY_EMOJI } from "@/data/food-data"
import { cn } from "@/lib/utils"
import type { MealLog } from "@/types/food"

interface MealStoriesProps {
  meals: MealLog[]
  onAddNew: () => void
  onSelectMeal: (meal: MealLog) => void
}

export function MealStories({
  meals,
  onAddNew,
  onSelectMeal,
}: MealStoriesProps) {
  return (
    <div className="no-scrollbar -mx-3 flex items-start gap-3 overflow-x-auto px-3 py-1 sm:mx-0 sm:px-0">
      {/* Add New Story Circle */}
      <button
        type="button"
        onClick={onAddNew}
        className="flex w-16 shrink-0 flex-col items-center gap-1.5 active:scale-95"
      >
        <div className="relative flex size-16 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/35 bg-muted/40 transition-colors hover:border-foreground/50 hover:bg-muted/70">
          <IconPlus className="size-6 text-muted-foreground" />
        </div>
        <span className="w-full truncate text-center text-[11px] font-medium text-muted-foreground">
          Baru
        </span>
      </button>

      {/* Meal Moment Story Circles */}
      {meals.map((meal) => {
        const previewImg =
          meal.photoOriginalUrl ?? meal.stickers[0]?.cutoutUrl
        const fallbackEmoji =
          meal.stickers[0]?.category
            ? CATEGORY_EMOJI[meal.stickers[0].category]
            : "🍽️"

        return (
          <button
            key={meal.id}
            type="button"
            onClick={() => onSelectMeal(meal)}
            className="flex w-16 shrink-0 flex-col items-center gap-1.5 transition-transform active:scale-95"
          >
            {/* IG-style ring */}
            <div className="rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-500 to-zinc-300 p-[2px] shadow-xs dark:from-white dark:via-zinc-400 dark:to-zinc-600">
              <div className="rounded-full bg-background p-[2px]">
                <div
                  className={cn(
                    "flex size-[54px] items-center justify-center overflow-hidden rounded-full bg-muted",
                    !previewImg &&
                      `bg-gradient-to-br ${meal.photoAccent ?? "from-amber-100 to-orange-50"}`
                  )}
                >
                  {previewImg ? (
                    <img
                      src={previewImg}
                      alt={meal.title}
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl select-none">{fallbackEmoji}</span>
                  )}
                </div>
              </div>
            </div>
            <span className="w-full truncate text-center text-[11px] font-medium text-foreground">
              {meal.title}
            </span>
          </button>
        )
      })}
    </div>
  )
}
