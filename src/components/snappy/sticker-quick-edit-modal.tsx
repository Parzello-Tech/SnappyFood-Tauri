import * as React from "react"
import {
  IconCash,
  IconCheck,
  IconFlame,
  IconToolsKitchen2,
  IconX,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CATEGORY_EMOJI, FOOD_CATEGORIES } from "@/data/food-data"
import { cn } from "@/lib/utils"
import type { FoodCategory } from "@/types/food"

export interface EditableStickerFields {
  id: string
  name: string
  price: string
  calories: string
  category: FoodCategory
  cutoutUrl?: string
  caption?: string
}

interface StickerQuickEditModalProps {
  open: boolean
  index: number
  sticker: EditableStickerFields | null
  fallbackSrc?: string | null
  onChange: (patch: Partial<EditableStickerFields>) => void
  onClose: () => void
}

export function StickerQuickEditModal({
  open,
  index,
  sticker,
  fallbackSrc,
  onChange,
  onClose,
}: StickerQuickEditModalProps) {
  const [wiggling, setWiggling] = React.useState(false)

  if (!open || !sticker) return null

  const imgSrc = sticker.cutoutUrl ?? fallbackSrc ?? null
  const label = sticker.name.trim() || `Objek #${index + 1}`

  function handleWiggle() {
    setWiggling(false)
    window.requestAnimationFrame(() => {
      setWiggling(true)
      window.setTimeout(() => setWiggling(false), 480)
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail ${label}`}
      onClick={onClose}
      className="fixed inset-0 z-[65] flex flex-col justify-end bg-black/65 backdrop-blur-sm"
    >
      {/* Top-right Close */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup"
        className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 z-10 flex size-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-transform active:scale-90"
      >
        <IconX className="size-4.5" />
      </button>

      {/* Floating Sticker OUTSIDE the Drawer Card */}
      <div className="pointer-events-none flex flex-1 items-center justify-center px-6 pt-12 pb-4">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            handleWiggle()
          }}
          aria-label={`Stiker ${index + 1}`}
          className={cn(
            "pointer-events-auto relative flex size-48 items-center justify-center transition-transform active:scale-95 sm:size-56",
            wiggling ? "animate-sticker-wiggle" : "animate-sticker-float-a"
          )}
        >
          <span className="pointer-events-none absolute top-1 left-1 z-10 flex size-6 items-center justify-center rounded-full bg-white text-xs font-bold text-zinc-950 shadow-lg ring-1 ring-black/10">
            {index + 1}
          </span>
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={label}
              className="size-full object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,0.45)]"
            />
          ) : (
            <span className="text-8xl drop-shadow-2xl select-none">
              {CATEGORY_EMOJI[sticker.category]}
            </span>
          )}
        </button>
      </div>

      {/* Bottom Slide-Up Drawer Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-slide-up-soft w-full rounded-t-[28px] border-t bg-background px-4 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-foreground shadow-[0_-12px_40px_rgba(0,0,0,0.25)]"
      >
        <div className="mx-auto flex w-full max-w-md flex-col gap-3">
          {/* Subtle Drawer Handle */}
          <div className="mx-auto mb-1 h-1.5 w-10 rounded-full bg-muted-foreground/25" />

          {/* Name Input with Icon */}
          <div className="relative">
            <IconToolsKitchen2 className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-10 pl-8.5 text-sm"
              value={sticker.name}
              onChange={(e) => onChange({ name: e.target.value })}
              placeholder={`Nama #${index + 1} (opsional)`}
              aria-label="Nama makanan"
            />
          </div>

          {/* Compact Price | Calories | Category Row */}
          <div className="grid grid-cols-12 gap-2">
            <div className="relative col-span-4">
              <IconCash className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-emerald-600/80 dark:text-emerald-400" />
              <Input
                inputMode="numeric"
                className="h-9 pr-2 pl-7 text-xs"
                value={sticker.price}
                onChange={(e) => onChange({ price: e.target.value })}
                placeholder="Rp 0"
                aria-label="Harga (Rp)"
              />
            </div>

            <div className="relative col-span-3">
              <IconFlame className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-orange-500/85" />
              <Input
                inputMode="numeric"
                className="h-9 pr-2 pl-7 text-xs"
                value={sticker.calories}
                onChange={(e) => onChange({ calories: e.target.value })}
                placeholder="kkal"
                aria-label="Kalori"
              />
            </div>

            <Select
              value={sticker.category}
              onValueChange={(v) => onChange({ category: v as FoodCategory })}
            >
              <SelectTrigger className="col-span-5 h-9 w-full px-2.5 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[80]">
                {FOOD_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {CATEGORY_EMOJI[cat]} {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            onClick={onClose}
            className="mt-1 h-10 w-full rounded-xl"
          >
            <IconCheck className="size-4" />
            Selesai
          </Button>
        </div>
      </div>
    </div>
  )
}
