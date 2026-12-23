import { formatRupiah } from "@/data/food-data"
import { cn } from "@/lib/utils"
import type { FoodSticker } from "@/types/food"

interface StickerChipProps {
  sticker: FoodSticker
  onClick?: () => void
  size?: "sm" | "md"
}

export function StickerChip({
  sticker,
  onClick,
  size = "md",
}: StickerChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex shrink-0 flex-col items-center gap-1.5 rounded-2xl border-2 border-white bg-card p-2.5 text-center shadow-md ring-1 ring-border/70 transition-all hover:-translate-y-0.5 hover:rotate-1 hover:shadow-lg active:scale-95 dark:border-zinc-700",
        size === "sm" ? "w-24 p-2" : "w-28 sm:w-32"
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-black/5 transition-transform group-hover:scale-105 dark:border-white/10",
          sticker.tintClass ?? "bg-muted/60",
          size === "sm" ? "size-14" : "size-16 sm:size-20"
        )}
      >
        {sticker.cutoutUrl ? (
          <img
            src={sticker.cutoutUrl}
            alt={sticker.name}
            className="size-full object-contain drop-shadow-md"
          />
        ) : (
          <span
            className={cn(
              "select-none drop-shadow-sm",
              size === "sm" ? "text-3xl" : "text-4xl"
            )}
            role="img"
            aria-label={sticker.name}
          >
            {sticker.emoji}
          </span>
        )}
      </div>

      <div className="w-full space-y-0.5">
        <p className="line-clamp-1 text-xs font-semibold leading-tight text-foreground">
          {sticker.name}
        </p>
        <p className="text-[11px] font-medium tabular-nums text-amber-700 dark:text-amber-400">
          {formatRupiah(sticker.price)}
        </p>
      </div>
    </button>
  )
}
