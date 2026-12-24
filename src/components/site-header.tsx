import { GlassCard } from "@/components/liquid-glass/glass-card"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

interface SiteHeaderProps {
  title?: string
}

export function SiteHeader({ title = "Hari Ini" }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 shrink-0 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 md:px-0 md:pt-0 md:pb-0">
      <GlassCard
        surface="hybrid"
        live
        className="flex h-(--header-height) w-full items-center gap-2 rounded-2xl px-3 sm:px-4 md:rounded-none md:px-6"
      >
        <div className="flex w-full items-center gap-1 lg:gap-2">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mx-2 data-[orientation=vertical]:h-4"
          />
          <h1 className="truncate text-base font-semibold tracking-tight">
            {title}
          </h1>
        </div>
      </GlassCard>
    </header>
  )
}
