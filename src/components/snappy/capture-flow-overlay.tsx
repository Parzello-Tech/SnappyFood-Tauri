import * as React from "react"
import {
  IconCameraRotate,
  IconChevronLeft,
  IconPhoto,
  IconPlus,
  IconSparkles,
  IconTrash,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"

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
import type { FoodCategory, FoodSticker, MealLog, MealType } from "@/types/food"

type FlowStep = "capture" | "processing" | "details"

interface DraftSticker {
  id: string
  name: string
  price: string
  calories: string
  category: FoodCategory
  cutoutUrl?: string
  caption?: string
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
        cutoutUrl: s.cutoutUrl ?? originalUrl ?? undefined,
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

  const canSave = stickers.some((s) => s.name.trim().length > 0)
  const mainStickerUrl = stickers[0]?.cutoutUrl ?? originalUrl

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

      {/* STEP 2: Processing Image via BGRemover API */}
      {step === "processing" && (
        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
          {originalUrl && (
            <img
              src={originalUrl}
              alt="Memproses foto"
              className="size-full object-cover opacity-55 blur-[2px] transition-all duration-500"
            />
          )}

          {/* Animated Glowing Scan Line */}
          <div className="animate-scan-line pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_24px_6px_rgba(251,191,36,0.65)]" />

          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
            <div className="relative flex size-24 items-center justify-center rounded-3xl border-2 border-white/80 bg-white/10 shadow-2xl backdrop-blur-md">
              <span className="absolute inset-0 animate-ping rounded-3xl border border-amber-400/50" />
              <IconSparkles className="size-10 animate-spin text-amber-300 [animation-duration:2.6s]" />
            </div>
            <div className="h-1.5 w-36 overflow-hidden rounded-full bg-white/20">
              <div className="animate-progress-indeterminate h-full w-1/2 rounded-full bg-amber-400" />
            </div>
          </div>

          {/* Allow cancel during API processing */}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Batal"
            className="absolute top-[max(1rem,env(safe-area-inset-top))] left-4 flex size-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md"
          >
            <IconX className="size-5" />
          </button>
        </div>
      )}

      {/* STEP 3: Result & Metadata Form */}
      {step === "details" && (
        <div className="flex flex-1 flex-col bg-background text-foreground">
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

          {/* Form Body */}
          <form
            id="snappy-details-form"
            onSubmit={handleSave}
            className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 overflow-y-auto px-4 py-5"
          >
            {/* Original vs Sticker Preview with Pop & Sparkle Burst */}
            <div className="flex items-center justify-center gap-5 py-1">
              <div className="animate-slide-up-soft flex flex-col items-center gap-1.5">
                <div className="size-20 overflow-hidden rounded-xl border bg-muted shadow-xs">
                  {originalUrl && (
                    <img
                      src={originalUrl}
                      alt="Foto asli"
                      className="size-full object-cover"
                    />
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground">Asli</span>
              </div>

              <span className="animate-slide-up-soft text-muted-foreground">
                →
              </span>

              <div className="relative flex flex-col items-center gap-1.5">
                {/* Sparkle Burst Particles */}
                <span
                  aria-hidden="true"
                  className="animate-sparkle-burst pointer-events-none absolute top-12 left-1/2 size-2.5 rounded-full bg-amber-400"
                  style={{ "--tx": "-56px", "--ty": "-42px" } as React.CSSProperties}
                />
                <span
                  aria-hidden="true"
                  className="animate-sparkle-burst pointer-events-none absolute top-12 left-1/2 size-2 rounded-full bg-orange-400"
                  style={{ "--tx": "58px", "--ty": "-36px" } as React.CSSProperties}
                />
                <span
                  aria-hidden="true"
                  className="animate-sparkle-burst pointer-events-none absolute top-12 left-1/2 size-2 rounded-full bg-emerald-400"
                  style={{ "--tx": "52px", "--ty": "44px" } as React.CSSProperties}
                />
                <span
                  aria-hidden="true"
                  className="animate-sparkle-burst pointer-events-none absolute top-12 left-1/2 size-2.5 rounded-full bg-yellow-300"
                  style={{ "--tx": "-52px", "--ty": "40px" } as React.CSSProperties}
                />

                <div className="animate-sticker-pop flex size-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-[repeating-conic-gradient(#f4f4f5_0%_25%,#ffffff_0%_50%)] bg-[length:14px_14px] p-1 shadow-xl ring-1 ring-border dark:border-zinc-700 dark:bg-[repeating-conic-gradient(#27272a_0%_25%,#18181b_0%_50%)]">
                  {mainStickerUrl ? (
                    <img
                      src={mainStickerUrl}
                      alt="Stiker makanan"
                      className="size-full object-contain drop-shadow-md"
                    />
                  ) : null}
                </div>
                <span className="animate-slide-up-soft text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  Stiker
                </span>
              </div>
            </div>

            <div className="animate-slide-up-soft flex flex-col gap-5">
              {/* Meal Type Pills */}
              <div className="flex justify-center gap-1.5 overflow-x-auto pb-0.5">
                {MEAL_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMealType(type)}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      mealType === type
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background text-muted-foreground hover:bg-accent"
                    )}
                  >
                    {type}
                  </button>
                ))}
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
                    className="space-y-2.5 rounded-xl border bg-card p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      {item.cutoutUrl && (
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-white bg-muted/60 p-0.5 shadow-sm ring-1 ring-border dark:border-zinc-700">
                          <img
                            src={item.cutoutUrl}
                            alt={`Objek ${idx + 1}`}
                            className="size-full object-contain drop-shadow-xs"
                          />
                        </div>
                      )}
                      <div className="flex-1 space-y-1">
                        <Label className="text-[11px] text-muted-foreground">
                          Nama #{idx + 1}
                        </Label>
                        <Input
                          placeholder="cth. Nasi Goreng"
                          value={item.name}
                          onChange={(e) =>
                            handleUpdateSticker(item.id, {
                              name: e.target.value,
                            })
                          }
                          autoFocus={idx === 0}
                        />
                      </div>
                      {stickers.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="mt-5 size-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleRemoveSticker(item.id)}
                          aria-label="Hapus objek"
                        >
                          <IconTrash className="size-4" />
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">
                          Harga (Rp)
                        </Label>
                        <Input
                          inputMode="numeric"
                          placeholder="15000"
                          value={item.price}
                          onChange={(e) =>
                            handleUpdateSticker(item.id, {
                              price: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">
                          Kalori
                        </Label>
                        <Input
                          inputMode="numeric"
                          placeholder="350"
                          value={item.calories}
                          onChange={(e) =>
                            handleUpdateSticker(item.id, {
                              calories: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">
                          Kategori
                        </Label>
                        <Select
                          value={item.category}
                          onValueChange={(v) =>
                            handleUpdateSticker(item.id, {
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
        </div>
      )}
    </div>
  )
}
