import { GlassCard } from "@/components/liquid-glass/glass-card"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

interface SiteHeaderProps {
  title?: string
}

export function SiteHeader({ title = "Hari Ini" }: SiteHeaderProps) {
  return (
    <header className="sticky top-[max(0.75rem,env(safe-area-inset-top))] z-30 mx-3 mt-3 shrink-0 md:top-0 md:mx-0 md:mt-0">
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
