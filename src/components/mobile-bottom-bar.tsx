import {
  IconChartBar,
  IconDashboard,
  IconHistory,
  IconSticker,
} from "@tabler/icons-react"

import { cn } from "@/lib/utils"

const items = [
  { value: "Hari Ini", label: "Hari Ini", icon: IconDashboard },
  { value: "Riwayat", label: "Riwayat", icon: IconHistory },
  { value: "Koleksi Stiker", label: "Stiker", icon: IconSticker },
  { value: "Statistik", label: "Statistik", icon: IconChartBar },
] as const

interface MobileBottomBarProps {
  activeItem: string
  onSelect: (id: string) => void
}

export function MobileBottomBar({
  activeItem,
  onSelect,
}: MobileBottomBarProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md md:hidden"
    >
      <div className="flex items-center justify-around rounded-full border border-black/10 bg-background/85 p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 dark:border-white/15 dark:shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
        {items.map((item) => {
          const Icon = item.icon
          const isActive = activeItem === item.value
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onSelect(item.value)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[11px] font-medium transition-all active:scale-95",
                isActive
                  ? "bg-zinc-900 text-white shadow-sm dark:bg-white dark:text-zinc-950"
                  : "text-muted-foreground hover:bg-accent/70 hover:text-foreground"
              )}
            >
              <Icon className="size-5" />
              <span className="leading-none">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
