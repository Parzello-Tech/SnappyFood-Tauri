import * as React from "react"
import {
  IconCamera,
  IconCut,
  IconPlus,
  IconSparkles,
  IconTrash,
} from "@tabler/icons-react"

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
  getTodayIso,
  MEAL_TYPES,
} from "@/data/food-data"
import type { FoodCategory, FoodSticker, MealLog, MealType } from "@/types/food"

interface DraftSticker {
  id: string
  name: string
  price: string
  calories: string
  category: FoodCategory
}

interface CaptureMealDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialPhotoUrl?: string | null
  onSaveMeal: (meal: MealLog) => void
}

export function CaptureMealDrawer({
  open,
  onOpenChange,
  initialPhotoUrl,
  onSaveMeal,
}: CaptureMealDrawerProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [title, setTitle] = React.useState("")
  const [mealType, setMealType] = React.useState<MealType>("Makan Siang")
  const [location, setLocation] = React.useState("")
  const [photoUrl, setPhotoUrl] = React.useState<string | null>(null)
  const [removeBgPreview, setRemoveBgPreview] = React.useState(true)
  const [stickers, setStickers] = React.useState<DraftSticker[]>([
    {
      id: "draft-1",
      name: "",
      price: "",
      calories: "",
      category: "Makanan Utama",
    },
  ])

  React.useEffect(() => {
    if (open && initialPhotoUrl) {
      setPhotoUrl(initialPhotoUrl)
    }
  }, [open, initialPhotoUrl])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  function addDraftSticker() {
    setStickers((prev) => [
      ...prev,
      {
        id: `draft-${Date.now()}`,
        name: "",
        price: "",
        calories: "",
        category: "Camilan",
      },
    ])
  }

  function updateDraftSticker(
    id: string,
    patch: Partial<DraftSticker>
  ) {
    setStickers((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    )
  }

  function removeDraftSticker(id: string) {
    setStickers((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev
    )
  }

  function resetForm() {
    setTitle("")
    setLocation("")
    setMealType("Makan Siang")
    setPhotoUrl(null)
    setStickers([
      {
        id: `draft-${Date.now()}`,
        name: "",
        price: "",
        calories: "",
        category: "Makanan Utama",
      },
    ])
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const validStickers: FoodSticker[] = stickers
      .filter((s) => s.name.trim())
      .map((s) => ({
        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: s.name.trim(),
        price: Number(s.price.replace(/\D/g, "")) || 0,
        calories: Number(s.calories.replace(/\D/g, "")) || undefined,
        category: s.category,
        emoji: CATEGORY_EMOJI[s.category],
        tintClass: CATEGORY_TINT[s.category],
        cutoutUrl: removeBgPreview && photoUrl ? photoUrl : undefined,
      }))

    if (validStickers.length === 0) return

    const now = new Date()
    const hh = String(now.getHours()).padStart(2, "0")
    const mm = String(now.getMinutes()).padStart(2, "0")

    const newMeal: MealLog = {
      id: `meal-${Date.now()}`,
      date: getTodayIso(),
      time: `${hh}:${mm}`,
      mealType,
      title: title.trim() || `${mealType} Hari Ini`,
      location: location.trim() || undefined,
      mood: "Enak banget",
      photoOriginalUrl: photoUrl ?? undefined,
      photoAccent:
        "from-amber-200/70 via-orange-100/60 to-yellow-50/80 dark:from-amber-950/60 dark:via-orange-950/40 dark:to-background",
      stickers: validStickers,
    }

    onSaveMeal(newMeal)
    resetForm()
    onOpenChange(false)
  }

  const canSave = stickers.some((s) => s.name.trim().length > 0)

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[92vh]">
        <div className="mx-auto w-full max-w-2xl overflow-y-auto">
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <IconCamera className="size-5 text-amber-600" />
              Foto & Buat Stiker Makanan
            </DrawerTitle>
            <DrawerDescription>
              Foto asli akan tersimpan, lalu setiap objek makanan bisa dibuat
              stiker lengkap dengan nama, harga, dan kategori.
            </DrawerDescription>
          </DrawerHeader>

          <form onSubmit={handleSave} className="space-y-4 px-4 pb-2">
            {/* Photo picker */}
            <div className="space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex flex-col gap-3 rounded-xl border border-dashed bg-muted/40 p-3 sm:flex-row sm:items-center">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt="Preview foto makanan"
                    className="h-28 w-full rounded-lg border object-cover sm:w-36"
                  />
                ) : (
                  <div className="flex h-24 w-full items-center justify-center rounded-lg border bg-background text-muted-foreground sm:w-36">
                    <IconCamera className="size-8 opacity-60" />
                  </div>
                )}

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <IconCamera className="size-4" />
                      {photoUrl ? "Ganti Foto" : "Pilih / Ambil Foto"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={removeBgPreview ? "default" : "outline"}
                      onClick={() => setRemoveBgPreview((v) => !v)}
                    >
                      <IconCut className="size-4" />
                      {removeBgPreview ? "Mode Stiker Aktif" : "Hapus BG & Crop"}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Simulasi UI: foto asli tetap tersimpan dan dipakai sebagai
                    preview stiker. Pemrosesan hapus background otomatis siap
                    dihubungkan ke backend Rust/AI.
                  </p>
                </div>
              </div>
            </div>

            {/* Meal metadata */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="meal-title">Judul Momen Makan</Label>
                <Input
                  id="meal-title"
                  placeholder="cth. Makan siang bareng tim"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Waktu Makan</Label>
                <Select
                  value={mealType}
                  onValueChange={(v) => setMealType(v as MealType)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MEAL_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="meal-location">Lokasi / Tempat (opsional)</Label>
              <Input
                id="meal-location"
                placeholder="cth. Warung Mba Yanti"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            {/* Food Stickers inside this photo */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-1.5">
                  <IconSparkles className="size-4 text-amber-500" />
                  Objek Makanan / Stiker ({stickers.length})
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addDraftSticker}
                >
                  <IconPlus className="size-4" />
                  Tambah Objek
                </Button>
              </div>

              <div className="space-y-2.5">
                {stickers.map((item, idx) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 gap-2 rounded-xl border bg-card p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="space-y-1 sm:col-span-4">
                      <Label className="text-xs">
                        Nama Makanan #{idx + 1}
                      </Label>
                      <Input
                        placeholder="cth. Nasi Goreng"
                        value={item.name}
                        onChange={(e) =>
                          updateDraftSticker(item.id, { name: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-3">
                      <Label className="text-xs">Harga (Rp)</Label>
                      <Input
                        inputMode="numeric"
                        placeholder="15000"
                        value={item.price}
                        onChange={(e) =>
                          updateDraftSticker(item.id, { price: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-3">
                      <Label className="text-xs">Kategori</Label>
                      <Select
                        value={item.category}
                        onValueChange={(v) =>
                          updateDraftSticker(item.id, {
                            category: v as FoodCategory,
                          })
                        }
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
                    <div className="flex items-center gap-1 sm:col-span-2">
                      <div className="flex-1 space-y-1">
                        <Label className="text-xs">kkal</Label>
                        <Input
                          inputMode="numeric"
                          placeholder="350"
                          value={item.calories}
                          onChange={(e) =>
                            updateDraftSticker(item.id, {
                              calories: e.target.value,
                            })
                          }
                        />
                      </div>
                      {stickers.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="mt-5 shrink-0 text-muted-foreground hover:text-destructive"
                          onClick={() => removeDraftSticker(item.id)}
                          aria-label="Hapus objek makanan"
                        >
                          <IconTrash className="size-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <DrawerFooter className="px-0 pt-2">
              <Button
                type="submit"
                disabled={!canSave}
                className="bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
              >
                <IconSparkles className="size-4" />
                Simpan Foto & Stiker
              </Button>
              <DrawerClose asChild>
                <Button type="button" variant="outline">
                  Batal
                </Button>
              </DrawerClose>
            </DrawerFooter>
          </form>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
