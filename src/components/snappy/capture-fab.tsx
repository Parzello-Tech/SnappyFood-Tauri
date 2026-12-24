import { IconCamera } from "@tabler/icons-react"

import { GlassButton } from "@/components/liquid-glass/glass-button"

interface CaptureFabProps {
  onClick: () => void
}

export function CaptureFab({ onClick }: CaptureFabProps) {
  return (
    <div className="fixed right-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 md:right-6 md:bottom-6">
      <GlassButton
        material="tinted"
        size="xl"
        onClick={onClick}
        aria-label="Ambil foto makanan"
        className="!size-14 !min-w-14 !rounded-full !bg-zinc-900 !p-0 !text-white shadow-[0_12px_28px_rgba(0,0,0,0.22)] dark:!bg-white dark:!text-zinc-950"
      >
        <IconCamera className="!size-6" />
      </GlassButton>
    </div>
  )
}
