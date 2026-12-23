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
      className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 size-14 rounded-full bg-amber-600 text-white shadow-lg ring-4 ring-background/60 transition-transform hover:scale-105 hover:bg-amber-700 active:scale-95 md:right-6 md:bottom-6 dark:bg-amber-500 dark:hover:bg-amber-600"
    >
      <IconCamera className="size-6" />
    </Button>
  )
}
