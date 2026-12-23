import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import { formatRupiah, formatRupiahCompact } from "@/data/food-data"
import type { DailyChartPoint } from "@/types/food"

const chartConfig = {
  spend: {
    label: "Pengeluaran",
    color: "hsl(32 95% 44%)",
  },
  stickers: {
    label: "Jumlah Stiker",
    color: "hsl(160 84% 39%)",
  },
} satisfies ChartConfig

interface FoodSpendingChartProps {
  data: DailyChartPoint[]
}

export function FoodSpendingChart({ data }: FoodSpendingChartProps) {
  const [metric, setMetric] = React.useState<"spend" | "stickers">("spend")

  return (
    <Card className="@container/card">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">7 Hari Terakhir</CardTitle>
        <CardDescription className="text-xs">
          {metric === "spend" ? "Pengeluaran harian" : "Stiker harian"}
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={metric}
            onValueChange={(v) => {
              if (v === "spend" || v === "stickers") setMetric(v)
            }}
            variant="outline"
            size="sm"
          >
            <ToggleGroupItem value="spend" className="px-3">
              Pengeluaran
            </ToggleGroupItem>
            <ToggleGroupItem value="stickers" className="px-3">
              Stiker
            </ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-2 sm:px-6 sm:pt-4">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[200px] w-full sm:h-[240px]"
        >
          <AreaChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
            <defs>
              <linearGradient id="fillSpend" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-spend)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--color-spend)" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="fillStickers" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-stickers)"
                  stopOpacity={0.35}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-stickers)"
                  stopOpacity={0.02}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  formatter={(value) => {
                    const num = Number(value ?? 0)
                    return metric === "spend"
                      ? formatRupiah(num)
                      : `${num} stiker`
                  }}
                />
              }
            />
            <Area
              dataKey={metric}
              type="monotone"
              fill={metric === "spend" ? "url(#fillSpend)" : "url(#fillStickers)"}
              stroke={
                metric === "spend"
                  ? "var(--color-spend)"
                  : "var(--color-stickers)"
              }
              strokeWidth={2.5}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ChartContainer>
        <div className="mt-2 flex items-center justify-between px-2 text-xs text-muted-foreground sm:px-0">
          <span>
            Total 7 hari:{" "}
            <strong className="text-foreground">
              {metric === "spend"
                ? formatRupiah(data.reduce((sum, d) => sum + d.spend, 0))
                : `${data.reduce((sum, d) => sum + d.stickers, 0)} stiker`}
            </strong>
          </span>
          <span>
            Rata-rata:{" "}
            <strong className="text-foreground">
              {metric === "spend"
                ? `${formatRupiahCompact(
                    data.reduce((sum, d) => sum + d.spend, 0) /
                      Math.max(1, data.length)
                  )}/hari`
                : `${Math.round(
                    data.reduce((sum, d) => sum + d.stickers, 0) /
                      Math.max(1, data.length)
                  )} stiker/hari`}
            </strong>
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
