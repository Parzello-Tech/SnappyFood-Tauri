import {
  IconFlame,
  IconSticker,
  IconWallet,
  IconBolt,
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
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      <Card className="py-0">
        <CardContent className="flex flex-col gap-2 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Hari Ini</span>
            <IconWallet className="size-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
            {formatRupiah(todaySpend)}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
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
        <CardContent className="flex flex-col gap-2 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Stiker</span>
            <IconSticker className="size-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
            {todayStickers}
          </div>
          <span className="text-[11px] text-muted-foreground">
            {todayMeals} foto tersimpan
          </span>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="flex flex-col gap-2 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Streak</span>
            <IconFlame className="size-4 text-orange-500" />
          </div>
          <div className="text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
            {streakDays} Hari
          </div>
          <span className="text-[11px] text-muted-foreground">
            Aktif harian
          </span>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="flex flex-col gap-2 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Kalori</span>
            <IconBolt className="size-4 text-sky-500" />
          </div>
          <div className="text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
            {todayCalories.toLocaleString("id-ID")}
          </div>
          <span className="text-[11px] text-muted-foreground">
            kkal / 2.100
          </span>
        </CardContent>
      </Card>
    </div>
  )
}
