import * as React from "react"
import {
  IconFocus2,
  IconMinus,
  IconPlus,
  IconRestore,
  IconX,
} from "@tabler/icons-react"

import { cn } from "@/lib/utils"
import type { BoundingBox } from "@/types/food"

export interface PhotoHighlightItem {
  id: string
  index: number
  label: string
  bbox: BoundingBox
}

interface PhotoZoomViewerProps {
  open: boolean
  src: string | null
  title?: string
  highlights?: PhotoHighlightItem[]
  onHighlightClick?: (id: string) => void
  onClose: () => void
}

const MIN_SCALE = 1
const MAX_SCALE = 4

export function PhotoZoomViewer({
  open,
  src,
  title = "Foto Asli",
  highlights = [],
  onHighlightClick,
  onClose,
}: PhotoZoomViewerProps) {
  const [scale, setScale] = React.useState(1)
  const [offset, setOffset] = React.useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = React.useState(false)
  const [showHighlights, setShowHighlights] = React.useState(true)
  const [focusedId, setFocusedId] = React.useState<string | null>(null)

  const dragRef = React.useRef<{
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)
  const pinchRef = React.useRef<{
    startDist: number
    startScale: number
  } | null>(null)
  const lastTapRef = React.useRef(0)

  React.useEffect(() => {
    if (open) {
      setScale(1)
      setOffset({ x: 0, y: 0 })
      setIsDragging(false)
      setShowHighlights(true)
      setFocusedId(null)
    }
  }, [open, src])

  if (!open || !src) return null

  const hasHighlights = highlights.length > 0

  function clampScale(next: number) {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(next.toFixed(2))))
  }

  function applyScale(next: number) {
    const clamped = clampScale(next)
    setScale(clamped)
    if (clamped <= 1) {
      setOffset({ x: 0, y: 0 })
    }
  }

  function handleReset() {
    setScale(1)
    setOffset({ x: 0, y: 0 })
    setFocusedId(null)
  }

  function handleWheel(e: React.WheelEvent) {
    e.preventDefault()
    const delta = e.deltaY < 0 ? 0.35 : -0.35
    applyScale(scale + delta)
  }

  function handleDoubleToggle() {
    if (scale > 1.05) {
      handleReset()
    } else {
      setScale(2.5)
    }
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      pinchRef.current = {
        startDist: Math.hypot(dx, dy),
        startScale: scale,
      }
      dragRef.current = null
      setIsDragging(false)
    } else if (e.touches.length === 1) {
      const now = Date.now()
      if (now - lastTapRef.current < 260) {
        handleDoubleToggle()
        lastTapRef.current = 0
        return
      }
      lastTapRef.current = now

      if (scale > 1) {
        dragRef.current = {
          startX: e.touches[0].clientX,
          startY: e.touches[0].clientY,
          originX: offset.x,
          originY: offset.y,
        }
        setIsDragging(true)
      }
    }
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      const dist = Math.hypot(dx, dy)
      if (pinchRef.current.startDist > 0) {
        applyScale(
          (pinchRef.current.startScale * dist) / pinchRef.current.startDist
        )
      }
    } else if (e.touches.length === 1 && dragRef.current && scale > 1) {
      setOffset({
        x:
          dragRef.current.originX +
          (e.touches[0].clientX - dragRef.current.startX),
        y:
          dragRef.current.originY +
          (e.touches[0].clientY - dragRef.current.startY),
      })
    }
  }

  function handleTouchEnd() {
    pinchRef.current = null
    dragRef.current = null
    setIsDragging(false)
  }

  function handleMouseDown(e: React.MouseEvent) {
    if (scale <= 1) return
    e.preventDefault()
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    }
    setIsDragging(true)
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!dragRef.current || scale <= 1) return
    setOffset({
      x: dragRef.current.originX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (e.clientY - dragRef.current.startY),
    })
  }

  function handleMouseUp() {
    dragRef.current = null
    setIsDragging(false)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] flex flex-col bg-black text-white select-none"
    >
      {/* Top minimal bar */}
      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{title}</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] tabular-nums backdrop-blur-md">
            {Math.round(scale * 100)}%
          </span>
        </div>
        <div className="flex items-center gap-2">
          {hasHighlights && (
            <button
              type="button"
              onClick={() => {
                setShowHighlights((v) => !v)
                setFocusedId(null)
              }}
              aria-label="Toggle sorot objek"
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium backdrop-blur-md transition-colors active:scale-95",
                showHighlights
                  ? "bg-white text-black"
                  : "bg-white/15 text-white hover:bg-white/25"
              )}
            >
              <IconFocus2 className="size-3.5" />
              <span>{highlights.length}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup foto"
            className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-transform active:scale-90"
          >
            <IconX className="size-4.5" />
          </button>
        </div>
      </header>

      {/* Fullscreen Pan & Zoom Surface */}
      <div
        onWheel={handleWheel}
        onDoubleClick={handleDoubleToggle}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={() => {
          if (focusedId) setFocusedId(null)
        }}
        className={cn(
          "flex flex-1 items-center justify-center overflow-hidden touch-none",
          scale > 1
            ? isDragging
              ? "cursor-grabbing"
              : "cursor-grab"
            : "cursor-zoom-in"
        )}
      >
        <div
          className="relative inline-block max-h-full max-w-full will-change-transform"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: isDragging ? "none" : "transform 180ms ease-out",
          }}
        >
          <img
            src={src}
            alt={title}
            draggable={false}
            className="block max-h-screen max-w-screen object-contain"
          />

          {/* Normalized Bounding Box Highlight & Spotlight Mask Overlay */}
          {showHighlights &&
            highlights.map((h) => {
              const isFocused = focusedId === h.id
              const hasOtherFocus = focusedId !== null && !isFocused

              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    if (isFocused && onHighlightClick) {
                      onHighlightClick(h.id)
                    } else {
                      setFocusedId(isFocused ? null : h.id)
                    }
                  }}
                  aria-label={`Objek ${h.index}: ${h.label}`}
                  className={cn(
                    "absolute cursor-pointer rounded-xl border-2 transition-all duration-200",
                    isFocused
                      ? "z-20 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.58)]"
                      : hasOtherFocus
                        ? "z-10 border-white/35 opacity-40"
                        : "z-10 border-white/85 bg-white/5 hover:border-white hover:bg-white/10"
                  )}
                  style={{
                    left: `${h.bbox.x * 100}%`,
                    top: `${h.bbox.y * 100}%`,
                    width: `${h.bbox.width * 100}%`,
                    height: `${h.bbox.height * 100}%`,
                  }}
                >
                  <span className="absolute -top-2.5 -left-2.5 flex size-5 items-center justify-center rounded-full bg-white text-[10px] font-bold text-black shadow-md">
                    {h.index}
                  </span>
                  {isFocused && (
                    <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
                      {h.label}
                    </span>
                  )}
                </button>
              )
            })}
        </div>
      </div>

      {/* Bottom Zoom Controls */}
      <div className="absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-10 flex justify-center px-4">
        <div className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/55 p-1 shadow-xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => applyScale(scale - 0.5)}
            disabled={scale <= MIN_SCALE}
            aria-label="Perkecil"
            className="flex size-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 disabled:opacity-35"
          >
            <IconMinus className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset zoom"
            className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium tabular-nums text-white/90 transition-colors hover:bg-white/15"
          >
            <IconRestore className="size-3.5" />
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => applyScale(scale + 0.5)}
            disabled={scale >= MAX_SCALE}
            aria-label="Perbesar"
            className="flex size-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 disabled:opacity-35"
          >
            <IconPlus className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
