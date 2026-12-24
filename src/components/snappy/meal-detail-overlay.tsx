import * as React from "react"
import {
  IconCalendar,
  IconCash,
  IconChevronLeft,
  IconClock,
  IconCut,
  IconFlame,
  IconMapPin,
  IconNotes,
  IconPlus,
  IconToolsKitchen2,
  IconTrash,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"

import { ManualCropPicker } from "@/components/snappy/manual-crop-picker"
import { MealTypePills } from "@/components/snappy/meal-type-pills"
import { PhotoZoomViewer } from "@/components/snappy/photo-zoom-viewer"
import { useBackHistory } from "@/hooks/use-back-history"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  formatRupiah,
} from "@/data/food-data"
import { cn } from "@/lib/utils"
import type {
  BoundingBox,
  FoodCategory,
  FoodSticker,
  MealLog,
  MealType,
} from "@/types/food"

interface DraftSticker {
  id: string
  name: string
  price: string
  calories: string
  category: FoodCategory
  cutoutUrl?: string
  note?: string
  bbox?: BoundingBox
}

interface MealDetailOverlayProps {
  meal: MealLog | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (updated: MealLog) => Promise<void> | void
  onDelete: (mealId: string) => Promise<void> | void
}

export function MealDetailOverlay({
  meal,
  open,
  onOpenChange,
  onSave,
  onDelete,
}: MealDetailOverlayProps) {
  const [title, setTitle] = React.useState("")
  const [location, setLocation] = React.useState("")
  const [date, setDate] = React.useState("")
  const [time, setTime] = React.useState("")
  const [mealType, setMealType] = React.useState<MealType>("Makan Siang")
  const [stickers, setStickers] = React.useState<DraftSticker[]>([])
  const [saving, setSaving] = React.useState(false)
  const [wigglingId, setWigglingId] = React.useState<string | null>(null)
  const [previewItem, setPreviewItem] = React.useState<{
    src: string
    label: string
    isOriginal?: boolean
  } | null>(null)
  const [previewBg, setPreviewBg] = React.useState<"checker" | "light" | "dark">(
    "checker"
  )
  const [zoomPhotoOpen, setZoomPhotoOpen] = React.useState(false)
  const [cropPickerOpen, setCropPickerOpen] = React.useState(false)
  const [recropTargetId, setRecropTargetId] = React.useState<string | null>(null)

  // Register every layer in LIFO order on the Android back stack
  useBackHistory(open && Boolean(meal), () => onOpenChange(false), "meal-detail")
  useBackHistory(
    open && Boolean(previewItem),
    () => setPreviewItem(null),
    "detail-sticker-preview"
  )
  useBackHistory(
    open && zoomPhotoOpen,
    () => setZoomPhotoOpen(false),
    "detail-photo-zoom"
  )
  useBackHistory(
    open && cropPickerOpen,
    () => {
      setCropPickerOpen(false)
      setRecropTargetId(null)
    },
    "detail-crop-picker"
  )

  React.useEffect(() => {
    if (open && meal) {
      setTitle(meal.title)
      setLocation(meal.location ?? "")
      setDate(meal.date)
      setTime(meal.time)
      setMealType(meal.mealType)
      setStickers(
        meal.stickers.map((s) => ({
          id: s.id,
          name: s.name,
          price: s.price ? String(s.price) : "",
          calories: s.calories ? String(s.calories) : "",
          category: s.category,
          cutoutUrl: s.cutoutUrl,
          note: s.note,
          bbox: s.bbox,
        }))
      )
      setPreviewItem(null)
      setZoomPhotoOpen(false)
      setCropPickerOpen(false)
      setRecropTargetId(null)
      setSaving(false)
    }
  }, [open, meal])

  if (!open || !meal) return null

  const floatClasses = [
    "animate-sticker-float-a",
    "animate-sticker-float-b",
    "animate-sticker-float-c",
  ]

  function triggerWiggle(id: string) {
    setWigglingId(null)
    window.requestAnimationFrame(() => {
      setWigglingId(id)
      window.setTimeout(() => {
        setWigglingId((cur) => (cur === id ? null : cur))
      }, 480)
    })
  }

  function handleAddSticker() {
    if (meal?.photoOriginalUrl) {
      setRecropTargetId(null)
      setCropPickerOpen(true)
      return
    }
    setStickers((prev) => [
      ...prev,
      {
        id: `stk-${Date.now()}`,
        name: "",
        price: "",
        calories: "",
        category: "Camilan",
      },
    ])
  }

  function handleCropConfirmed(croppedUrl: string, bbox: BoundingBox) {
    if (recropTargetId) {
      setStickers((prev) =>
        prev.map((item) =>
          item.id === recropTargetId
            ? { ...item, cutoutUrl: croppedUrl, bbox }
            : item
        )
      )
      toast.success("Potongan objek diperbarui")
    } else {
      setStickers((prev) => [
        ...prev,
        {
          id: `stk-${Date.now()}`,
          name: "",
          price: "",
          calories: "",
          category: "Camilan",
          cutoutUrl: croppedUrl,
          bbox,
        },
      ])
      toast.success("Objek baru ditambahkan")
    }
    setRecropTargetId(null)
    setCropPickerOpen(false)
  }

  function handleUpdateSticker(id: string, patch: Partial<DraftSticker>) {
    setStickers((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    )
  }

  function handleRemoveSticker(id: string) {
    setStickers((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev
    )
  }

  const totalPrice = stickers.reduce(
    (sum, s) => sum + (Number(s.price.replace(/\D/g, "")) || 0),
    0
  )
  const totalCalories = stickers.reduce(
    (sum, s) => sum + (Number(s.calories.replace(/\D/g, "")) || 0),
    0
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!meal || stickers.length === 0) return

    const updatedStickers: FoodSticker[] = stickers.map((s, idx) => ({
      id: s.id,
      mealId: meal.id,
      name: s.name.trim() || `Makanan #${idx + 1}`,
      price: Number(s.price.replace(/\D/g, "")) || 0,
      calories: Number(s.calories.replace(/\D/g, "")) || undefined,
      category: s.category,
      emoji: CATEGORY_EMOJI[s.category],
      tintClass: CATEGORY_TINT[s.category],
      cutoutUrl: s.cutoutUrl,
      note: s.note,
      bbox: s.bbox,
    }))

    setSaving(true)
    try {
      await onSave({
        ...meal,
        date: date || meal.date,
        time: time || meal.time,
        mealType,
        title: title.trim() || updatedStickers[0].name,
        location: location.trim() || undefined,
        stickers: updatedStickers,
      })
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background text-foreground">
      <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between border-b px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
            aria-label="Kembali"
          >
            <IconChevronLeft className="size-5" />
          </Button>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Detail Catatan</h2>
            <Badge variant="secondary" className="text-[10px]">
              {stickers.length} stiker
            </Badge>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => {
              void onDelete(meal.id)
              onOpenChange(false)
            }}
            aria-label="Hapus catatan"
          >
            <IconTrash className="size-4.5" />
          </Button>
        </header>

        {/* Scrollable Body */}
        <form
          id="meal-detail-form"
          onSubmit={handleSubmit}
          className="mx-auto min-h-0 w-full max-w-xl flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-5"
        >
          {/* Full-Card Original Photo + Floating Stickers in Footer */}
          <div className="shrink-0 overflow-hidden rounded-2xl border bg-card shadow-sm">
            <button
              type="button"
              onClick={() => {
                if (meal.photoOriginalUrl) {
                  setZoomPhotoOpen(true)
                }
              }}
              aria-label="Preview foto asli"
              className={cn(
                "group relative block aspect-[16/10] w-full overflow-hidden bg-gradient-to-br sm:aspect-[16/9]",
                meal.photoOriginalUrl ? "cursor-zoom-in" : "cursor-default",
                meal.photoAccent ??
                  "from-amber-100 to-orange-50 dark:from-amber-950/50 dark:to-card"
              )}
            >
              {meal.photoOriginalUrl ? (
                <img
                  src={meal.photoOriginalUrl}
                  alt={meal.title}
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-6xl select-none">
                  {stickers[0]?.category
                    ? CATEGORY_EMOJI[stickers[0].category]
                    : "🍽️"}
                </div>
              )}
              <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                {meal.time} · Asli
              </span>
              <span className="pointer-events-none absolute top-2.5 right-2.5 rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-md">
                {stickers.length} objek
              </span>
            </button>

            {/* Card Footer: Floating Ragdoll Stickers */}
            <div className="relative border-t bg-gradient-to-b from-muted/30 to-background px-3 py-3.5">
              <div className="flex flex-wrap items-center justify-center gap-3">
                {stickers.map((stk, idx) => {
                  const src = stk.cutoutUrl ?? meal.photoOriginalUrl
                  const floatClass = floatClasses[idx % floatClasses.length]
                  const isWiggling = wigglingId === stk.id
                  const label = stk.name.trim() || `Stiker #${idx + 1}`

                  return (
                    <div
                      key={stk.id}
                      className="flex flex-col items-center gap-1"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          triggerWiggle(stk.id)
                          if (src) {
                            setPreviewItem({ src, label })
                          }
                        }}
                        aria-label={`Preview ${label}`}
                        className={cn(
                          "group relative flex cursor-zoom-in items-center justify-center rounded-xl p-1 transition-transform active:scale-90",
                          stickers.length <= 2
                            ? "size-18 sm:size-20"
                            : "size-16 sm:size-18",
                          isWiggling ? "animate-sticker-wiggle" : floatClass
                        )}
                        style={{ animationDelay: `${idx * 240}ms` }}
                      >
                        <span className="pointer-events-none absolute -top-0.5 -left-0.5 z-10 flex size-4.5 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-bold text-white shadow-sm ring-1 ring-white dark:bg-white dark:text-zinc-950 dark:ring-zinc-900">
                          {idx + 1}
                        </span>
                        {src ? (
                          <img
                            src={src}
                            alt={label}
                            className="size-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.2)] transition-transform group-hover:scale-105"
                          />
                        ) : (
                          <span className="text-3xl">
                            {CATEGORY_EMOJI[stk.category]}
                          </span>
                        )}
                      </button>
                      <span className="max-w-20 truncate text-[10px] font-medium text-muted-foreground">
                        {label}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Meal Type Pills (monochrome icons, horizontal scroll) */}
          <MealTypePills value={mealType} onChange={setMealType} />

          {/* Title & optional location (minimal with icons) */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="relative">
                <IconNotes className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="edit-meal-title"
                  className="h-9 pl-8.5 text-sm"
                  placeholder="Judul catatan (opsional)"
                  aria-label="Judul catatan"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="relative">
                <IconMapPin className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="edit-meal-loc"
                  className="h-9 pl-8.5 text-sm"
                  placeholder="Lokasi (opsional)"
                  aria-label="Lokasi"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>

            {/* Date & Time Row (minimal with icons) */}
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <IconCalendar className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="date"
                  className="h-9 pl-8 text-xs"
                  aria-label="Tanggal"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="relative">
                <IconClock className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="time"
                  className="h-9 pl-8 text-xs"
                  aria-label="Waktu"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Compact Sticker Object Cards */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">
                Objek Makanan ({stickers.length})
              </Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 gap-1 px-2.5 text-xs"
                onClick={handleAddSticker}
              >
                <IconPlus className="size-3.5" />
                Objek
              </Button>
            </div>

            {stickers.map((item, idx) => (
              <div
                key={item.id}
                className="space-y-2 rounded-xl border bg-card p-2.5"
              >
                {/* Row 1: Numbered Thumbnail + Name with Icon + Actions */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const src = item.cutoutUrl ?? meal.photoOriginalUrl
                      if (src) {
                        setPreviewItem({
                          src,
                          label: item.name.trim() || `Objek #${idx + 1}`,
                        })
                      }
                    }}
                    aria-label={`Preview objek ${idx + 1}`}
                    className="relative flex size-10 shrink-0 cursor-zoom-in items-center justify-center overflow-visible rounded-lg border border-white bg-muted/60 p-0.5 shadow-xs ring-1 ring-border transition-transform hover:scale-105 active:scale-95 dark:border-zinc-700"
                  >
                    <span className="pointer-events-none absolute -top-1.5 -left-1.5 z-10 flex size-4.5 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-bold text-white shadow-sm ring-1 ring-white dark:bg-white dark:text-zinc-950 dark:ring-zinc-900">
                      {idx + 1}
                    </span>
                    {item.cutoutUrl ? (
                      <img
                        src={item.cutoutUrl}
                        alt={`Objek ${idx + 1}`}
                        className="size-full rounded-md object-contain"
                      />
                    ) : (
                      <span className="text-xl">
                        {CATEGORY_EMOJI[item.category]}
                      </span>
                    )}
                  </button>
                  <div className="relative flex-1">
                    <IconToolsKitchen2 className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="h-8 pl-8 text-sm"
                      placeholder={`Nama #${idx + 1} (opsional)`}
                      aria-label={`Nama objek ${idx + 1}`}
                      value={item.name}
                      onChange={(e) =>
                        handleUpdateSticker(item.id, { name: e.target.value })
                      }
                    />
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    {meal.photoOriginalUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-foreground"
                        onClick={() => {
                          setRecropTargetId(item.id)
                          setCropPickerOpen(true)
                        }}
                        aria-label="Pilih ulang objek di gambar"
                      >
                        <IconCut className="size-3.5" />
                      </Button>
                    )}
                    {stickers.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleRemoveSticker(item.id)}
                        aria-label="Hapus objek"
                      >
                        <IconTrash className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Row 2: Compact Harga | Kalori | Kategori with Icons */}
                <div className="grid grid-cols-12 gap-1.5">
                  <div className="relative col-span-4">
                    <IconCash className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-emerald-600/80 dark:text-emerald-400" />
                    <Input
                      inputMode="numeric"
                      className="h-8 pr-2 pl-7 text-xs"
                      placeholder="Rp 0"
                      aria-label="Harga (Rp)"
                      value={item.price}
                      onChange={(e) =>
                        handleUpdateSticker(item.id, { price: e.target.value })
                      }
                    />
                  </div>
                  <div className="relative col-span-3">
                    <IconFlame className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-orange-500/85" />
                    <Input
                      inputMode="numeric"
                      className="h-8 pr-2 pl-7 text-xs"
                      placeholder="kkal"
                      aria-label="Kalori"
                      value={item.calories}
                      onChange={(e) =>
                        handleUpdateSticker(item.id, { calories: e.target.value })
                      }
                    />
                  </div>
                  <Select
                    value={item.category}
                    onValueChange={(v) =>
                      handleUpdateSticker(item.id, {
                        category: v as FoodCategory,
                      })
                    }
                  >
                    <SelectTrigger
                      size="sm"
                      className="col-span-5 h-8 w-full px-2 text-xs"
                    >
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
              </div>
            ))}
          </div>

          {/* Summary Bar */}
          <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3.5 py-2.5 text-xs">
            <span className="text-muted-foreground tabular-nums">
              {totalCalories > 0
                ? `± ${totalCalories.toLocaleString("id-ID")} kkal`
                : `${stickers.length} item`}
            </span>
            <span className="text-sm font-semibold tabular-nums">
              {formatRupiah(totalPrice)}
            </span>
          </div>
        </form>

        {/* Bottom Sticky Save */}
        <footer className="shrink-0 border-t bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-xl">
            <Button
              type="submit"
              form="meal-detail-form"
              disabled={saving || stickers.length === 0}
              className="h-11 w-full rounded-xl"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </footer>
      </div>

      {/* Fullscreen Cutout / Original Preview Modal */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewItem.label}`}
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/80 p-5 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setPreviewItem(null)}
            aria-label="Tutup preview"
            className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 flex size-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-transform active:scale-95"
          >
            <IconX className="size-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-sticker-pop flex w-full max-w-sm flex-col items-center gap-4"
          >
            <div
              className={cn(
                "flex aspect-square w-full items-center justify-center overflow-hidden rounded-3xl border-4 border-white/90 p-4 shadow-2xl",
                previewItem.isOriginal
                  ? "bg-black p-0"
                  : previewBg === "checker"
                    ? "bg-[repeating-conic-gradient(#e4e4e7_0%_25%,#ffffff_0%_50%)] bg-[length:20px_20px]"
                    : previewBg === "light"
                      ? "bg-white"
                      : "bg-zinc-900"
              )}
            >
              <img
                src={previewItem.src}
                alt={previewItem.label}
                className={cn(
                  "size-full",
                  previewItem.isOriginal
                    ? "object-contain"
                    : "object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.3)]"
                )}
              />
            </div>

            <p className="text-base font-semibold text-white">
              {previewItem.label}
            </p>

            {!previewItem.isOriginal && (
              <div className="flex items-center gap-1.5 rounded-full bg-white/15 p-1 backdrop-blur-md">
                {(
                  [
                    { id: "checker", label: "Transparan" },
                    { id: "light", label: "Terang" },
                    { id: "dark", label: "Gelap" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreviewBg(opt.id)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      previewBg === opt.id
                        ? "bg-white text-black"
                        : "text-white/80 hover:text-white"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Original Photo Zoom Viewer */}
      <PhotoZoomViewer
        open={zoomPhotoOpen}
        src={meal.photoOriginalUrl ?? null}
        title="Foto Asli"
        highlights={stickers
          .map((s, idx) =>
            s.bbox
              ? {
                  id: s.id,
                  index: idx + 1,
                  label: s.name.trim() || `Objek #${idx + 1}`,
                  bbox: s.bbox,
                }
              : null
          )
          .filter((x): x is NonNullable<typeof x> => Boolean(x))}
        onHighlightClick={(id) => {
          const idx = stickers.findIndex((s) => s.id === id)
          const target = stickers[idx]
          if (target?.cutoutUrl) {
            setZoomPhotoOpen(false)
            setPreviewItem({
              src: target.cutoutUrl,
              label: target.name.trim() || `Objek #${idx + 1}`,
            })
          }
        }}
        onClose={() => setZoomPhotoOpen(false)}
      />

      {/* Manual Crop Picker on Original Photo */}
      <ManualCropPicker
        open={cropPickerOpen}
        imageUrl={meal.photoOriginalUrl ?? null}
        onClose={() => {
          setCropPickerOpen(false)
          setRecropTargetId(null)
        }}
        onConfirm={handleCropConfirmed}
      />
    </div>
  )
}
