import * as React from "react"
import {
  IconCameraRotate,
  IconChevronLeft,
  IconCookie,
  IconCut,
  IconMoon,
  IconPhoto,
  IconPlus,
  IconSun,
  IconSunrise,
  IconTrash,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"

import { ManualCropPicker } from "@/components/snappy/manual-crop-picker"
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
  getTodayIso,
  MEAL_TYPES,
} from "@/data/food-data"
import { removeFoodBackground } from "@/services/bg-remover"
import { cn } from "@/lib/utils"
import type {
  BoundingBox,
  FoodCategory,
  FoodSticker,
  MealLog,
  MealType,
} from "@/types/food"

type FlowStep = "capture" | "processing" | "details"

interface DraftSticker {
  id: string
  name: string
  price: string
  calories: string
  category: FoodCategory
  cutoutUrl?: string
  caption?: string
  bbox?: BoundingBox
}

interface CaptureFlowOverlayProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaveMeal: (meal: MealLog) => void
}

export function CaptureFlowOverlay({
  open,
  onOpenChange,
  onSaveMeal,
}: CaptureFlowOverlayProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const cancelRef = React.useRef(false)

  const [step, setStep] = React.useState<FlowStep>("capture")
  const [facingMode, setFacingMode] = React.useState<"environment" | "user">(
    "environment"
  )
  const [cameraReady, setCameraReady] = React.useState(false)
  const [flashing, setFlashing] = React.useState(false)
  const [originalUrl, setOriginalUrl] = React.useState<string | null>(null)
  const [usedFallback, setUsedFallback] = React.useState(false)
  const [wigglingId, setWigglingId] = React.useState<string | null>(null)
  const [previewItem, setPreviewItem] = React.useState<{
    src: string
    label: string
    caption?: string
    isOriginal?: boolean
  } | null>(null)
  const [previewBg, setPreviewBg] = React.useState<"checker" | "light" | "dark">(
    "checker"
  )
  const [cropPickerOpen, setCropPickerOpen] = React.useState(false)
  const [recropTargetId, setRecropTargetId] = React.useState<string | null>(null)

  // Step 3 form state
  const [title, setTitle] = React.useState("")
  const [mealType, setMealType] = React.useState<MealType>("Makan Siang")
  const [stickers, setStickers] = React.useState<DraftSticker[]>([
    {
      id: "draft-1",
      name: "",
      price: "",
      calories: "",
      category: "Makanan Utama",
    },
  ])

  const stopCamera = React.useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraReady(false)
  }, [])

  const startCamera = React.useCallback(async () => {
    stopCamera()
    if (!navigator.mediaDevices?.getUserMedia) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
      setCameraReady(true)
    } catch {
      setCameraReady(false)
    }
  }, [facingMode, stopCamera])

  // Reset and manage camera lifecycle when opened/closed
  React.useEffect(() => {
    if (open) {
      cancelRef.current = false
      setStep("capture")
      setOriginalUrl(null)
      setUsedFallback(false)
      setPreviewItem(null)
      setCropPickerOpen(false)
      setRecropTargetId(null)
      setTitle("")
      setMealType("Makan Siang")
      setStickers([
        {
          id: `draft-${Date.now()}`,
          name: "",
          price: "",
          calories: "",
          category: "Makanan Utama",
        },
      ])
    } else {
      cancelRef.current = true
      stopCamera()
    }
  }, [open, stopCamera])

  React.useEffect(() => {
    if (open && step === "capture") {
      void startCamera()
    } else {
      stopCamera()
    }
    return () => stopCamera()
  }, [open, step, startCamera, stopCamera])

  async function beginProcessing(dataUrl: string) {
    stopCamera()
    setOriginalUrl(dataUrl)
    setUsedFallback(false)
    setStep("processing")

    const result = await removeFoodBackground(dataUrl, {
      modelLabel: "Cepat (512px — Rekomendasi CPU)",
      bgLabel: "Transparan",
      outputFormatLabel: "WebP (Ukuran Kecil)",
      autoCrop: true,
      splitObjects: true,
    })

    if (cancelRef.current) return

    const ts = Date.now()
    const generatedDrafts: DraftSticker[] = result.stickers.map((item, i) => ({
      id: `draft-${ts}-${i}`,
      name: "",
      price: "",
      calories: "",
      category: i === 0 ? "Makanan Utama" : "Camilan",
      cutoutUrl: item.cutoutUrl,
      caption: item.caption,
    }))

    setUsedFallback(result.usedFallback)
    setStickers(generatedDrafts)
    setStep("details")

    if (result.usedFallback) {
      toast.warning("BG Remover offline, menggunakan crop lokal.")
    } else if (result.objectCount > 1) {
      toast.success(`${result.objectCount} objek makanan dipisahkan!`)
    }
  }

  function handleShutter() {
    setFlashing(true)
    window.setTimeout(() => setFlashing(false), 260)

    if (cameraReady && videoRef.current) {
      const video = videoRef.current
      const canvas = document.createElement("canvas")
      canvas.width = video.videoWidth || 1080
      canvas.height = video.videoHeight || 1080
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9)
        window.setTimeout(() => void beginProcessing(dataUrl), 120)
        return
      }
    }
    fileInputRef.current?.click()
  }

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        void beginProcessing(reader.result)
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ""
  }

  function handleAddSticker() {
    if (originalUrl) {
      setRecropTargetId(null)
      setCropPickerOpen(true)
      return
    }
    setStickers((prev) => [
      ...prev,
      {
        id: `draft-${Date.now()}`,
        name: "",
        price: "",
        calories: "",
        category: "Camilan",
        cutoutUrl: prev[0]?.cutoutUrl,
      },
    ])
  }

  function handleCropConfirmed(croppedUrl: string, bbox: BoundingBox) {
    if (recropTargetId) {
      setStickers((prev) =>
        prev.map((item) =>
          item.id === recropTargetId
            ? {
                ...item,
                cutoutUrl: croppedUrl,
                bbox,
                caption: "Crop manual",
              }
            : item
        )
      )
      toast.success("Potongan objek diperbarui")
    } else {
      setStickers((prev) => [
        ...prev,
        {
          id: `draft-${Date.now()}`,
          name: "",
          price: "",
          calories: "",
          category: "Camilan",
          cutoutUrl: croppedUrl,
          bbox,
          caption: "Crop manual",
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

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const validStickers: FoodSticker[] = stickers.map((s, idx) => ({
      id: `stk-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: s.name.trim() || `Makanan #${idx + 1}`,
      price: Number(s.price.replace(/\D/g, "")) || 0,
      calories: Number(s.calories.replace(/\D/g, "")) || undefined,
      category: s.category,
      emoji: CATEGORY_EMOJI[s.category],
      tintClass: CATEGORY_TINT[s.category],
      cutoutUrl: s.cutoutUrl ?? originalUrl ?? undefined,
      bbox: s.bbox,
    }))

    if (validStickers.length === 0) return

    const now = new Date()
    const hh = String(now.getHours()).padStart(2, "0")
    const mm = String(now.getMinutes()).padStart(2, "0")

    onSaveMeal({
      id: `meal-${Date.now()}`,
      date: getTodayIso(),
      time: `${hh}:${mm}`,
      mealType,
      title: title.trim() || validStickers[0].name,
      mood: "Enak banget",
      photoOriginalUrl: originalUrl ?? undefined,
      photoAccent:
        "from-amber-200/70 via-orange-100/60 to-yellow-50/80 dark:from-amber-950/60 dark:via-orange-950/40 dark:to-background",
      stickers: validStickers,
    })

    onOpenChange(false)
  }

  if (!open) return null

  const canSave = stickers.length > 0
  const uniqueStickers = stickers.filter((s, idx, arr) => {
    if (!s.cutoutUrl) return idx === 0
    return arr.findIndex((other) => other.cutoutUrl === s.cutoutUrl) === idx
  })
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

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFilePick}
        className="hidden"
      />

      {/* STEP 1: Pure Fullscreen Capture (No extra text/UI) */}
      {step === "capture" && (
        <div className="animate-camera-open relative flex flex-1 flex-col overflow-hidden bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={cn(
              "size-full object-cover transition-opacity duration-300",
              cameraReady ? "opacity-100" : "opacity-0"
            )}
          />

          {!cameraReady && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Pilih foto"
              className="absolute inset-0 flex items-center justify-center bg-zinc-950 text-zinc-500 transition-colors hover:text-zinc-300"
            >
              <IconPhoto className="size-16 stroke-[1.25]" />
            </button>
          )}

          {/* Subtle Viewfinder Corner Reticles */}
          <div className="animate-reticle-in pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative size-60 sm:size-72">
              <span className="absolute top-0 left-0 size-7 rounded-tl-2xl border-t-2 border-l-2 border-white/80" />
              <span className="absolute top-0 right-0 size-7 rounded-tr-2xl border-t-2 border-r-2 border-white/80" />
              <span className="absolute bottom-0 left-0 size-7 rounded-bl-2xl border-b-2 border-l-2 border-white/80" />
              <span className="absolute right-0 bottom-0 size-7 rounded-br-2xl border-r-2 border-b-2 border-white/80" />
            </div>
          </div>

          {/* Shutter Flash */}
          {flashing && (
            <div className="animate-camera-flash pointer-events-none absolute inset-0 bg-white" />
          )}

          {/* Top-left Close only */}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Tutup"
            className="animate-camera-controls-in absolute top-[max(1rem,env(safe-area-inset-top))] left-4 flex size-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-transform active:scale-95"
          >
            <IconX className="size-5" />
          </button>

          {/* Bottom Camera Controls only */}
          <div className="animate-camera-controls-in absolute inset-x-0 bottom-[max(2rem,env(safe-area-inset-bottom))] flex items-center justify-around px-8">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Galeri"
              className="flex size-12 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-transform active:scale-95"
            >
              <IconPhoto className="size-6" />
            </button>

            <button
              type="button"
              onClick={handleShutter}
              aria-label="Ambil foto"
              className="flex size-20 items-center justify-center rounded-full border-4 border-white bg-white/20 p-1.5 backdrop-blur-xs transition-transform active:scale-90"
            >
              <span className="size-full rounded-full bg-white" />
            </button>

            <button
              type="button"
              onClick={() =>
                setFacingMode((m) =>
                  m === "environment" ? "user" : "environment"
                )
              }
              aria-label="Putar kamera"
              className="flex size-12 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-transform active:scale-95"
            >
              <IconCameraRotate className="size-6" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Processing Image (Minimal iOS Subject Lift style) */}
      {step === "processing" && (
        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black p-8">
          {/* Very subtle ambient tint from photo */}
          {originalUrl && (
            <img
              src={originalUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 size-full scale-110 object-cover opacity-20 blur-3xl"
            />
          )}

          {/* Clean single photo frame with delicate iOS shimmer */}
          <div className="relative flex flex-col items-center gap-5">
            <div className="relative size-60 overflow-hidden rounded-[28px] bg-zinc-900 shadow-[0_24px_60px_rgba(0,0,0,0.65)] ring-1 ring-white/12 sm:size-72">
              {originalUrl && (
                <img
                  src={originalUrl}
                  alt="Memproses foto"
                  className="animate-photo-breathe size-full object-cover opacity-90"
                />
              )}
              <div
                aria-hidden="true"
                className="animate-shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent"
              />
            </div>

            {/* Minimal frosted pill */}
            <div className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-[13px] font-medium tracking-[-0.01em] text-white/90 backdrop-blur-xl">
              <span
                aria-hidden="true"
                className="size-3.5 animate-spin rounded-full border-[1.75px] border-white/25 border-t-white"
              />
              <span>Memotong...</span>
            </div>
          </div>

          {/* Minimal circular close button */}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Batal"
            className="absolute top-[max(1rem,env(safe-area-inset-top))] left-4 flex size-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xl transition-transform active:scale-90"
          >
            <IconX className="size-4.5" />
          </button>
        </div>
      )}

      {/* STEP 3: Result & Metadata Form */}
      {step === "details" && (
        <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground">
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between border-b px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setStep("capture")}
              aria-label="Foto ulang"
            >
              <IconChevronLeft className="size-5" />
            </Button>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold">Lengkapi Data</h2>
              <Badge variant={usedFallback ? "outline" : "secondary"} className="text-[10px]">
                {usedFallback ? "Crop Lokal" : `${stickers.length} stiker`}
              </Badge>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              aria-label="Tutup"
            >
              <IconX className="size-5" />
            </Button>
          </header>

          {/* Form Body (scrolls cleanly without shrinking children) */}
          <form
            id="snappy-details-form"
            onSubmit={handleSave}
            className="mx-auto min-h-0 w-full max-w-xl flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-5"
          >
            {/* Original Full-Card Image + Floating Stickers in Card Footer */}
            <div className="shrink-0 overflow-hidden rounded-2xl border bg-card shadow-sm">
              {/* Full-size Original Photo */}
              <button
                type="button"
                onClick={() => {
                  if (originalUrl) {
                    setPreviewItem({
                      src: originalUrl,
                      label: "Foto Asli",
                      isOriginal: true,
                    })
                  }
                }}
                aria-label="Preview foto asli"
                className="group relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden bg-muted sm:aspect-[16/9]"
              >
                {originalUrl && (
                  <img
                    src={originalUrl}
                    alt="Foto asli"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                )}
                <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                  Asli
                </span>
                <span className="pointer-events-none absolute top-2.5 right-2.5 rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-md">
                  {uniqueStickers.length} objek
                </span>
              </button>

              {/* Card Footer: Floating Ragdoll Stickers */}
              <div className="relative border-t bg-gradient-to-b from-muted/30 to-background px-3 py-3.5">
                {/* Sparkle Burst Particles */}
                <span
                  aria-hidden="true"
                  className="animate-sparkle-burst pointer-events-none absolute top-1/2 left-1/2 size-2 rounded-full bg-amber-400"
                  style={{ "--tx": "-68px", "--ty": "-28px" } as React.CSSProperties}
                />
                <span
                  aria-hidden="true"
                  className="animate-sparkle-burst pointer-events-none absolute top-1/2 left-1/2 size-1.5 rounded-full bg-orange-400"
                  style={{ "--tx": "70px", "--ty": "-24px" } as React.CSSProperties}
                />
                <span
                  aria-hidden="true"
                  className="animate-sparkle-burst pointer-events-none absolute top-1/2 left-1/2 size-1.5 rounded-full bg-emerald-400"
                  style={{ "--tx": "62px", "--ty": "28px" } as React.CSSProperties}
                />
                <span
                  aria-hidden="true"
                  className="animate-sparkle-burst pointer-events-none absolute top-1/2 left-1/2 size-2 rounded-full bg-yellow-300"
                  style={{ "--tx": "-60px", "--ty": "26px" } as React.CSSProperties}
                />

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {uniqueStickers.map((stk, idx) => {
                    const src = stk.cutoutUrl ?? originalUrl
                    const floatClass = floatClasses[idx % floatClasses.length]
                    const isWiggling = wigglingId === stk.id
                    const label = stk.name.trim() || `Stiker #${idx + 1}`

                    return (
                      <div
                        key={stk.id}
                        className="animate-sticker-pop flex flex-col items-center gap-1"
                        style={{ animationDelay: `${idx * 100}ms` }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            triggerWiggle(stk.id)
                            if (src) {
                              setPreviewItem({
                                src,
                                label,
                                caption: stk.caption,
                              })
                            }
                          }}
                          aria-label={`Preview ${label}`}
                          className={cn(
                            "group relative flex cursor-zoom-in items-center justify-center rounded-xl p-1 transition-transform active:scale-90",
                            uniqueStickers.length <= 2
                              ? "size-18 sm:size-20"
                              : "size-16 sm:size-18",
                            isWiggling ? "animate-sticker-wiggle" : floatClass
                          )}
                          style={{ animationDelay: `${idx * 240}ms` }}
                        >
                          {src ? (
                            <img
                              src={src}
                              alt={label}
                              className="size-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.2)] transition-transform group-hover:scale-105"
                            />
                          ) : null}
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

            <div className="animate-slide-up-soft space-y-5">
              {/* Meal Type Pills (horizontal scroll, no scrollbar, with icons) */}
              <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-0.5">
                {MEAL_TYPES.map((type) => {
                  const active = mealType === type
                  const Icon =
                    type === "Sarapan"
                      ? IconSunrise
                      : type === "Makan Siang"
                        ? IconSun
                        : type === "Camilan"
                          ? IconCookie
                          : IconMoon
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setMealType(type)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all active:scale-95",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border/80 bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-3.5",
                          active
                            ? "text-amber-300"
                            : type === "Sarapan"
                              ? "text-amber-500"
                              : type === "Makan Siang"
                                ? "text-orange-500"
                                : type === "Camilan"
                                  ? "text-emerald-500"
                                  : "text-indigo-500"
                        )}
                      />
                      <span>{type}</span>
                    </button>
                  )
                })}
              </div>

              {/* Optional Meal Title */}
              <div className="space-y-1.5">
                <Label htmlFor="detail-title" className="text-xs">
                  Judul Catatan (opsional)
                </Label>
                <Input
                  id="detail-title"
                  placeholder="cth. Makan Siang Kantin"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {/* Sticker Objects */}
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
                    {/* Row 1: Thumbnail + Full-width Name + Actions */}
                    <div className="flex items-center gap-2">
                      {item.cutoutUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              src: item.cutoutUrl!,
                              label: item.name.trim() || `Objek #${idx + 1}`,
                              caption: item.caption,
                            })
                          }
                          aria-label={`Preview objek ${idx + 1}`}
                          className="flex size-10 shrink-0 cursor-zoom-in items-center justify-center overflow-hidden rounded-lg border border-white bg-muted/60 p-0.5 shadow-xs ring-1 ring-border transition-transform hover:scale-105 active:scale-95 dark:border-zinc-700"
                        >
                          <img
                            src={item.cutoutUrl}
                            alt={`Objek ${idx + 1}`}
                            className="size-full object-contain"
                          />
                        </button>
                      )}
                      <Input
                        className="h-8 flex-1 text-sm"
                        placeholder={`Nama #${idx + 1} (opsional)`}
                        value={item.name}
                        onChange={(e) =>
                          handleUpdateSticker(item.id, {
                            name: e.target.value,
                          })
                        }
                      />
                      <div className="flex shrink-0 items-center gap-0.5">
                        {originalUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-amber-600"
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

                    {/* Row 2: Compact Harga | Kalori | Kategori */}
                    <div className="grid grid-cols-12 gap-1.5">
                      <Input
                        inputMode="numeric"
                        className="col-span-4 h-8 px-2.5 text-xs"
                        placeholder="Rp 0"
                        aria-label="Harga (Rp)"
                        value={item.price}
                        onChange={(e) =>
                          handleUpdateSticker(item.id, {
                            price: e.target.value,
                          })
                        }
                      />
                      <Input
                        inputMode="numeric"
                        className="col-span-3 h-8 px-2.5 text-xs"
                        placeholder="kkal"
                        aria-label="Kalori"
                        value={item.calories}
                        onChange={(e) =>
                          handleUpdateSticker(item.id, {
                            calories: e.target.value,
                          })
                        }
                      />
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
            </div>
          </form>

          {/* Bottom Sticky Save */}
          <footer className="shrink-0 border-t bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="mx-auto max-w-xl">
              <Button
                type="submit"
                form="snappy-details-form"
                disabled={!canSave}
                className="h-11 w-full rounded-xl bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
              >
                Simpan Stiker
              </Button>
            </div>
          </footer>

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

                <div className="space-y-1 text-center text-white">
                  <p className="text-base font-semibold">{previewItem.label}</p>
                  {previewItem.caption && (
                    <p className="text-xs text-white/70">
                      {previewItem.caption}
                    </p>
                  )}
                </div>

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
          {/* Manual Object Picker / Crop Overlay */}
          <ManualCropPicker
            open={cropPickerOpen}
            imageUrl={originalUrl}
            onClose={() => {
              setCropPickerOpen(false)
              setRecropTargetId(null)
            }}
            onConfirm={handleCropConfirmed}
          />
        </div>
      )}
    </div>
  )
}
