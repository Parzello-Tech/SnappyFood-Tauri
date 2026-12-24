import {
  IconBuildingStore,
  IconCookie,
  IconCup,
  IconIceCream,
  IconMoon,
  IconMug,
  IconSparkles,
  IconSun,
  IconSunrise,
} from "@tabler/icons-react"

import { MEAL_TYPES } from "@/data/food-data"
import { cn } from "@/lib/utils"
import type { MealType } from "@/types/food"

const MEAL_TYPE_ICONS: Record<MealType, React.ComponentType<{ className?: string }>> = {
  Sarapan: IconSunrise,
  "Makan Siang": IconSun,
  "Makan Malam": IconMoon,
  Camilan: IconCookie,
  Dessert: IconIceCream,
  Minuman: IconCup,
  Coffeeshop: IconMug,
  Restoran: IconBuildingStore,
  "Jajan Malam": IconSparkles,
}

interface MealTypePillsProps {
  value: MealType
  onChange: (value: MealType) => void
}

export function MealTypePills({ value, onChange }: MealTypePillsProps) {
  return (
    <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-0.5">
      {MEAL_TYPES.map((type) => {
        const active = value === type
        const Icon = MEAL_TYPE_ICONS[type]
        return (
          <button
            key={type}
            type="button"
            onClick={() => onChange(type)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all active:scale-95",
              active
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border/80 bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="size-3.5" />
            <span>{type}</span>
          </button>
        )
      })}
    </div>
  )
}
