import { IconCamera } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"

interface CaptureFabProps {
  onClick: () => void
}

export function CaptureFab({ onClick }: CaptureFabProps) {
  return (
    <Button
      type="button"
      size="icon"
      onClick={onClick}
      aria-label="Ambil foto makanan"
      className="fixed right-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 size-14 rounded-full bg-zinc-900 text-white shadow-[0_12px_28px_rgba(0,0,0,0.24)] ring-4 ring-background/60 transition-transform hover:scale-105 hover:bg-zinc-800 active:scale-95 md:right-6 md:bottom-6 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
    >
      <IconCamera className="size-6" />
    </Button>
  )
}
