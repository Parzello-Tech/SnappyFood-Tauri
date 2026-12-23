import * as React from "react"
import { IconCheck, IconCut, IconX } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import type { BoundingBox } from "@/types/food"

interface ManualCropPickerProps {
  open: boolean
  imageUrl: string | null
  onClose: () => void
  onConfirm: (cutoutUrl: string, bbox: BoundingBox) => void
}

interface Point {
  x: number
  y: number
}

function cropImageByBbox(
  imageUrl: string,
  bbox: BoundingBox
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const sx = Math.round(bbox.x * img.width)
      const sy = Math.round(bbox.y * img.height)
      const sw = Math.max(1, Math.round(bbox.width * img.width))
      const sh = Math.max(1, Math.round(bbox.height * img.height))

      const maxOut = 512
      const scale = Math.min(1, maxOut / Math.max(sw, sh))
      const outW = Math.max(1, Math.round(sw * scale))
      const outH = Math.max(1, Math.round(sh * scale))

      const canvas = document.createElement("canvas")
      canvas.width = outW
      canvas.height = outH
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        resolve(imageUrl)
        return
      }

      const r = Math.min(outW, outH) * 0.14
      ctx.beginPath()
      ctx.roundRect(0, 0, outW, outH, r)
      ctx.closePath()
      ctx.clip()

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH)
      resolve(canvas.toDataURL("image/png"))
    }
    img.onerror = () => resolve(imageUrl)
    img.src = imageUrl
  })
}

export function ManualCropPicker({
  open,
  imageUrl,
  onClose,
  onConfirm,
}: ManualCropPickerProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [startPt, setStartPt] = React.useState<Point | null>(null)
  const [bbox, setBbox] = React.useState<BoundingBox | null>(null)
  const [isDragging, setIsDragging] = React.useState(false)
  const [cropping, setCropping] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      // Pre-select a centered box so user can immediately confirm or drag a new area
      setBbox({ x: 0.2, y: 0.2, width: 0.6, height: 0.6 })
      setStartPt(null)
      setIsDragging(false)
      setCropping(false)
    }
  }, [open])

  if (!open || !imageUrl) return null

  function getNormalizedPoint(e: React.PointerEvent<HTMLDivElement>): Point {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 }
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
    return { x, y }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    const pt = getNormalizedPoint(e)
    setStartPt(pt)
    setIsDragging(true)
    setBbox({ x: pt.x, y: pt.y, width: 0, height: 0 })
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || !startPt) return
    const pt = getNormalizedPoint(e)
    const x = Math.min(startPt.x, pt.x)
    const y = Math.min(startPt.y, pt.y)
    const width = Math.abs(pt.x - startPt.x)
    const height = Math.abs(pt.y - startPt.y)
    setBbox({ x, y, width, height })
  }

  function handlePointerUp() {
    setIsDragging(false)
    setStartPt(null)
  }

  const isValidBbox = Boolean(bbox && bbox.width >= 0.05 && bbox.height >= 0.05)

  async function handleConfirm() {
    if (!imageUrl || !bbox || !isValidBbox) return
    setCropping(true)
    const croppedUrl = await cropImageByBbox(imageUrl, bbox)
    setCropping(false)
    onConfirm(croppedUrl, bbox)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pilih objek pada gambar"
      className="fixed inset-0 z-[65] flex flex-col bg-black text-white"
    >
      {/* Top Bar */}
      <header className="flex shrink-0 items-center justify-between px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-white hover:bg-white/15 hover:text-white"
          aria-label="Batal"
        >
          <IconX className="size-5" />
        </Button>
        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <IconCut className="size-4 text-amber-400" />
          <span>Pilih Objek</span>
        </div>
        <div className="size-9" />
      </header>

      {/* Hint */}
      <p className="px-4 pb-2 text-center text-xs text-white/70">
        Geser jari/kursor di atas gambar untuk menandai area makanan
      </p>

      {/* Interactive Crop Surface */}
      <div className="flex min-h-0 flex-1 items-center justify-center p-4">
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative max-h-full max-w-full cursor-crosshair touch-none select-none overflow-hidden rounded-2xl border border-white/20 shadow-2xl"
        >
          <img
            src={imageUrl}
            alt="Pilih objek makanan"
            draggable={false}
            className="block max-h-[65vh] w-auto max-w-full object-contain"
          />

          {/* Selection Box with dark outer scrim */}
          {bbox && (
            <div
              className="pointer-events-none absolute rounded-xl border-2 border-amber-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.52)]"
              style={{
                left: `${bbox.x * 100}%`,
                top: `${bbox.y * 100}%`,
                width: `${bbox.width * 100}%`,
                height: `${bbox.height * 100}%`,
              }}
            >
              <span className="absolute -top-1.5 -left-1.5 size-3 rounded-full bg-amber-400 shadow" />
              <span className="absolute -top-1.5 -right-1.5 size-3 rounded-full bg-amber-400 shadow" />
              <span className="absolute -bottom-1.5 -left-1.5 size-3 rounded-full bg-amber-400 shadow" />
              <span className="absolute -right-1.5 -bottom-1.5 size-3 rounded-full bg-amber-400 shadow" />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action */}
      <footer className="shrink-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-md gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-11 flex-1 rounded-xl border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={!isValidBbox || cropping}
            onClick={() => void handleConfirm()}
            className="h-11 flex-1 rounded-xl bg-amber-500 text-black hover:bg-amber-400"
          >
            <IconCheck className="size-4" />
            {cropping ? "Memotong..." : "Potong Objek"}
          </Button>
        </div>
      </footer>
    </div>
  )
}
