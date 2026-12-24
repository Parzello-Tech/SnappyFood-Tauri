import * as React from "react"
import {
  IconCash,
  IconFlame,
  IconNotes,
  IconToolsKitchen2,
  IconTrash,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  CATEGORY_EMOJI,
  CATEGORY_TINT,
  FOOD_CATEGORIES,
} from "@/data/food-data"
import { useBackHistory } from "@/hooks/use-back-history"
import type { FoodCategory, FoodSticker } from "@/types/food"

interface StickerDetailDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mealId: string | null
  sticker: FoodSticker | null
  isNew?: boolean
  onSave: (mealId: string, updated: FoodSticker) => void
  onDelete: (mealId: string, stickerId: string) => void
}

export function StickerDetailDrawer({
  open,
  onOpenChange,
  mealId,
  sticker,
  isNew = false,
  onSave,
  onDelete,
}: StickerDetailDrawerProps) {
  const [name, setName] = React.useState("")
  const [price, setPrice] = React.useState("")
  const [calories, setCalories] = React.useState("")
  const [category, setCategory] = React.useState<FoodCategory>("Makanan Utama")
  const [note, setNote] = React.useState("")

  useBackHistory(open && Boolean(sticker), () => onOpenChange(false), "sticker-drawer")

  React.useEffect(() => {
    if (sticker) {
      setName(sticker.name)
      setPrice(sticker.price ? String(sticker.price) : "")
      setCalories(sticker.calories ? String(sticker.calories) : "")
      setCategory(sticker.category)
      setNote(sticker.note ?? "")
    }
  }, [sticker])

  if (!mealId || !sticker) return null

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!mealId || !sticker) return

    onSave(mealId, {
      ...sticker,
      name: name.trim() || sticker.name || "Makanan",
      price: Number(price.replace(/\D/g, "")) || 0,
      calories: Number(calories.replace(/\D/g, "")) || undefined,
      category,
      emoji: CATEGORY_EMOJI[category],
      tintClass: CATEGORY_TINT[category],
      note: note.trim() || undefined,
    })
    onOpenChange(false)
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="mx-auto w-full max-w-md pb-[max(1rem,env(safe-area-inset-bottom))]">
          <DrawerHeader className="pb-2 pt-2">
            <DrawerTitle className="text-center text-sm font-semibold">
              {isNew ? "Tambah Stiker" : "Stiker"}
            </DrawerTitle>
          </DrawerHeader>

          <form onSubmit={handleSubmit} className="space-y-3 px-4 pt-1">
            {/* Large Sticker Showcase */}
            <div className="flex justify-center py-2">
              <div
                className={`animate-sticker-float-a flex size-44 items-center justify-center overflow-hidden rounded-3xl border-4 border-white p-2 shadow-xl ring-1 ring-border/70 sm:size-48 dark:border-zinc-700 ${CATEGORY_TINT[category]}`}
              >
                {sticker.cutoutUrl ? (
                  <img
                    src={sticker.cutoutUrl}
                    alt={name || "Stiker"}
                    className="size-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.2)]"
                  />
                ) : (
                  <span className="text-7xl select-none">
                    {CATEGORY_EMOJI[category]}
                  </span>
                )}
              </div>
            </div>

            {/* Name Field with Icon */}
            <div className="relative">
              <IconToolsKitchen2 className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-9 pl-8.5 text-sm"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama makanan"
                aria-label="Nama makanan"
              />
            </div>

            {/* Price | Calories | Category Row with Icons */}
            <div className="grid grid-cols-12 gap-2">
              <div className="relative col-span-4">
                <IconCash className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-emerald-600/80 dark:text-emerald-400" />
                <Input
                  inputMode="numeric"
                  className="h-9 pr-2 pl-7 text-xs"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Rp 0"
                  aria-label="Harga (Rp)"
                />
              </div>

              <div className="relative col-span-3">
                <IconFlame className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-orange-500/85" />
                <Input
                  inputMode="numeric"
                  className="h-9 pr-2 pl-7 text-xs"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  placeholder="kkal"
                  aria-label="Kalori"
                />
              </div>

              <Select
                value={category}
                onValueChange={(v) => setCategory(v as FoodCategory)}
              >
                <SelectTrigger className="col-span-5 h-9 w-full px-2.5 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FOOD_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {CATEGORY_EMOJI[cat]} {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Note Field with Icon */}
            <div className="relative">
              <IconNotes className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-9 pl-8.5 text-xs"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan (opsional)"
                aria-label="Catatan"
              />
            </div>

            {/* Minimal Action Row */}
            <div className="flex items-center gap-2 pt-1">
              {!isNew && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10 shrink-0 rounded-xl text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    onDelete(mealId, sticker.id)
                    onOpenChange(false)
                  }}
                  aria-label="Hapus stiker"
                >
                  <IconTrash className="size-4" />
                </Button>
              )}
              <Button type="submit" className="h-10 flex-1 rounded-xl">
                Simpan
              </Button>
            </div>
          </form>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
