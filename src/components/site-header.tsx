import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

interface SiteHeaderProps {
  title?: string
}

export function SiteHeader({ title = "Hari Ini" }: SiteHeaderProps) {
  return (
    <header className="sticky top-[max(0.75rem,env(safe-area-inset-top))] z-30 mx-3 mt-3 flex h-(--header-height) shrink-0 items-center gap-2 rounded-2xl border bg-background/90 shadow-md backdrop-blur-md transition-[width,height] ease-linear supports-[backdrop-filter]:bg-background/75 group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) md:top-0 md:mx-0 md:mt-0 md:rounded-none md:border-x-0 md:border-t-0 md:bg-background/95 md:shadow-none md:backdrop-blur-sm">
      <div className="flex w-full items-center gap-1 px-3 sm:px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <h1 className="truncate text-base font-semibold">{title}</h1>
      </div>
    </header>
  )
}
