import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

interface SiteHeaderProps {
  title?: string
}

export function SiteHeader({ title = "Hari Ini" }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 shrink-0 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 md:px-0 md:pt-0 md:pb-0">
      <div className="flex h-(--header-height) w-full items-center gap-1 rounded-2xl border border-black/10 bg-background/85 px-3 shadow-[0_8px_24px_rgba(0,0,0,0.06)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 sm:px-4 md:rounded-none md:border-x-0 md:border-t-0 md:border-b-border md:bg-background/90 md:px-6 md:shadow-none lg:gap-2 dark:border-white/15">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <h1 className="truncate text-base font-semibold tracking-tight">
          {title}
        </h1>
      </div>
    </header>
  )
}
