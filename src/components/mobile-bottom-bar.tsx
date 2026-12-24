import {
  IconChartBar,
  IconDashboard,
  IconHistory,
  IconSticker,
} from "@tabler/icons-react"

import { GlassTabBar } from "@/components/liquid-glass/glass-tab-bar"

const items = [
  { value: "Hari Ini", label: "Hari Ini", icon: <IconDashboard /> },
  { value: "Riwayat", label: "Riwayat", icon: <IconHistory /> },
  { value: "Koleksi Stiker", label: "Stiker", icon: <IconSticker /> },
  { value: "Statistik", label: "Statistik", icon: <IconChartBar /> },
] as const

type NavValue = (typeof items)[number]["value"]

interface MobileBottomBarProps {
  activeItem: string
  onSelect: (id: string) => void
}

export function MobileBottomBar({
  activeItem,
  onSelect,
}: MobileBottomBarProps) {
  const safeValue: NavValue = items.some((i) => i.value === activeItem)
    ? (activeItem as NavValue)
    : "Hari Ini"

  return (
    <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md justify-center md:hidden">
      <GlassTabBar
        aria-label="Navigasi utama"
        value={safeValue}
        onValueChange={(val) => onSelect(val)}
        items={items}
        surface="hybrid"
        lens="frosted"
        live
        className="w-full"
      />
    </div>
  )
}
