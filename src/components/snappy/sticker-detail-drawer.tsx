import * as React from "react"
import { IconTrash } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
    if (!mealId || !sticker || !name.trim()) return

    onSave(mealId, {
      ...sticker,
      name: name.trim(),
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
        <div className="mx-auto w-full max-w-md">
          <DrawerHeader>
            <DrawerTitle>
              {isNew ? "Tambah Stiker Baru" : "Edit Stiker Makanan"}
            </DrawerTitle>
            <DrawerDescription>
              Atur nama, harga, kategori, atau catatan untuk objek makanan ini.
            </DrawerDescription>
          </DrawerHeader>

          <form onSubmit={handleSubmit} className="space-y-4 px-4">
            <div className="flex justify-center">
              <div
                className={`flex size-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white shadow-lg ring-1 ring-border ${CATEGORY_TINT[category]}`}
              >
                {sticker.cutoutUrl ? (
                  <img
                    src={sticker.cutoutUrl}
                    alt={name || "Stiker"}
                    className="size-full object-contain drop-shadow-md"
                  />
                ) : (
                  <span className="text-5xl">{CATEGORY_EMOJI[category]}</span>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stk-name">Nama Makanan</Label>
              <Input
                id="stk-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="cth. Ayam Geprek"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="stk-price">Harga (Rp)</Label>
                <Input
                  id="stk-price"
                  inputMode="numeric"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="15000"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stk-cal">Kalori (kkal)</Label>
                <Input
                  id="stk-cal"
                  inputMode="numeric"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  placeholder="350"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as FoodCategory)}
              >
                <SelectTrigger className="w-full">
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

            <div className="space-y-1.5">
              <Label htmlFor="stk-note">Catatan (opsional)</Label>
              <Input
                id="stk-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="cth. Pedas level 3, kurang manis"
              />
            </div>

            <DrawerFooter className="px-0">
              <Button type="submit" disabled={!name.trim()}>
                {isNew ? "Tambah Stiker" : "Simpan Perubahan"}
              </Button>
              {!isNew && (
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => {
                    onDelete(mealId, sticker.id)
                    onOpenChange(false)
                  }}
                >
                  <IconTrash className="size-4" />
                  Hapus Stiker
                </Button>
              )}
              <DrawerClose asChild>
                <Button type="button" variant="ghost">
                  Tutup
                </Button>
              </DrawerClose>
            </DrawerFooter>
          </form>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
