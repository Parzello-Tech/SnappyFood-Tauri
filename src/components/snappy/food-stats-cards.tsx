import {
  IconBolt,
  IconFlame,
  IconSticker,
  IconWallet,
} from "@tabler/icons-react"

import { Card, CardContent } from "@/components/ui/card"
import { formatRupiah } from "@/data/food-data"

interface FoodStatsCardsProps {
  todaySpend: number
  dailyBudget?: number
  todayStickers: number
  todayMeals: number
  todayCalories: number
  streakDays: number
}

export function FoodStatsCards({
  todaySpend,
  dailyBudget = 120000,
  todayStickers,
  todayMeals,
  todayCalories,
  streakDays,
}: FoodStatsCardsProps) {
  const budgetPct = Math.min(100, Math.round((todaySpend / dailyBudget) * 100))

  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3">
      <Card className="py-0">
        <CardContent className="flex flex-col gap-1 p-2.5 sm:p-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium">Hari Ini</span>
            <IconWallet className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-base font-bold leading-tight tracking-tight tabular-nums sm:text-lg">
            {formatRupiah(todaySpend)}
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all ${
                budgetPct <= 100 ? "bg-emerald-500" : "bg-rose-500"
              }`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="flex flex-col gap-1 p-2.5 sm:p-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium">Stiker</span>
            <IconSticker className="size-3.5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-bold leading-tight tracking-tight tabular-nums sm:text-lg">
              {todayStickers}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {todayMeals} foto
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="flex flex-col gap-1 p-2.5 sm:p-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium">Streak</span>
            <IconFlame className="size-3.5 text-orange-500" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-bold leading-tight tracking-tight tabular-nums sm:text-lg">
              {streakDays} Hari
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="flex flex-col gap-1 p-2.5 sm:p-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium">Kalori</span>
            <IconBolt className="size-3.5 text-sky-500" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-bold leading-tight tracking-tight tabular-nums sm:text-lg">
              {todayCalories.toLocaleString("id-ID")}
            </span>
            <span className="text-[10px] text-muted-foreground">kkal</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
