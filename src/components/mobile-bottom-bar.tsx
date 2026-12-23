import {
  IconChartBar,
  IconDashboard,
  IconHistory,
  IconMenu2,
  IconSticker,
} from "@tabler/icons-react"

import { useSidebar } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

export interface MobileNavItem {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const navItems: MobileNavItem[] = [
  { id: "Hari Ini", label: "Hari Ini", icon: IconDashboard },
  { id: "Riwayat", label: "Riwayat", icon: IconHistory },
  { id: "Koleksi Stiker", label: "Stiker", icon: IconSticker },
  { id: "Statistik", label: "Statistik", icon: IconChartBar },
]

interface MobileBottomBarProps {
  activeItem: string
  onSelect: (id: string) => void
}

export function MobileBottomBar({
  activeItem,
  onSelect,
}: MobileBottomBarProps) {
  const { toggleSidebar } = useSidebar()

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md md:hidden"
    >
      <div className="flex items-center justify-around rounded-2xl border bg-background/90 p-1.5 shadow-lg backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeItem === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-12 min-w-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors active:scale-95",
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="size-5" />
              <span className="leading-none">{item.label}</span>
            </button>
          )
        })}

        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Buka menu"
          className="flex min-h-12 min-w-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground active:scale-95"
        >
          <IconMenu2 className="size-5" />
          <span className="leading-none">Lainnya</span>
        </button>
      </div>
    </nav>
  )
}
