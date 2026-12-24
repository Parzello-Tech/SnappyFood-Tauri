import * as React from "react"
import { IconPlanet, IconSparkles } from "@tabler/icons-react"

import { cn } from "@/lib/utils"

export interface TrayStickerItem {
  id: string
  index: number
  label: string
  src?: string
  fallbackEmoji: string
}

interface RagdollStickerTrayProps {
  items: TrayStickerItem[]
  onTapSticker: (item: TrayStickerItem) => void
  className?: string
}

interface Body {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  va: number
  radius: number
  dragging: boolean
}

export function RagdollStickerTray({
  items,
  onTapSticker,
  className,
}: RagdollStickerTrayProps) {
  const trayRef = React.useRef<HTMLDivElement>(null)
  const itemElsRef = React.useRef<Map<string, HTMLButtonElement>>(new Map())
  const bodiesRef = React.useRef<Map<string, Body>>(new Map())
  const dragStateRef = React.useRef<{
    id: string
    pointerId: number
    startX: number
    startY: number
    lastX: number
    lastY: number
    lastTime: number
    moved: boolean
    offsetX: number
    offsetY: number
  } | null>(null)

  const [gravityOn, setGravityOn] = React.useState(true)
  const gravityRef = React.useRef(true)
  gravityRef.current = gravityOn

  // Live phone tilt gravity vector from DeviceOrientation (null = default downward)
  const tiltGravityRef = React.useRef<{ gx: number; gy: number } | null>(null)
  const lastAccelRef = React.useRef<{
    x: number
    y: number
    z: number
    t: number
  } | null>(null)

  const size = items.length <= 2 ? 72 : items.length <= 4 ? 64 : 56
  const radius = size / 2
  const trayHeight = items.length <= 2 ? 128 : 148

  // Spawn or sync physics bodies whenever items change
  React.useEffect(() => {
    const tray = trayRef.current
    const width = tray?.clientWidth || 320
    const map = bodiesRef.current
    const activeIds = new Set(items.map((i) => i.id))

    for (const id of Array.from(map.keys())) {
      if (!activeIds.has(id)) map.delete(id)
    }

    const count = Math.max(1, items.length)
    items.forEach((item, idx) => {
      if (map.has(item.id)) {
        map.get(item.id)!.radius = radius
        return
      }
      const spacing = Math.min(size + 14, (width - radius * 2) / Math.max(1, count - 1 || 1))
      const startRowWidth = count > 1 ? spacing * (count - 1) : 0
      const baseX = width / 2 - startRowWidth / 2 + idx * spacing
      map.set(item.id, {
        id: item.id,
        x: Math.max(radius + 8, Math.min(width - radius - 8, baseX)),
        y: radius + 6 + (idx % 2) * 14,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -1.5 - Math.random() * 1.5,
        angle: (Math.random() - 0.5) * 18,
        va: (Math.random() - 0.5) * 1.8,
        radius,
        dragging: false,
      })
    })
  }, [items, radius, size])

  // Listen to phone gyroscope (tilt) & accelerometer (shake)
  React.useEffect(() => {
    if (typeof window === "undefined") return

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return
      // Clamp natural portrait tilt angles (-45..45 deg) into gravity components
      const gamma = Math.max(-55, Math.min(55, e.gamma))
      const beta = Math.max(-55, Math.min(75, e.beta))
      // Neutral upright hold (~45deg) gives subtle downward pull; tilting tilts stickers!
      const gx = (gamma / 45) * 0.55
      const gy = ((beta - 12) / 45) * 0.55
      tiltGravityRef.current = {
        gx: Math.max(-0.65, Math.min(0.65, gx)),
        gy: Math.max(-0.55, Math.min(0.68, gy)),
      }
    }

    const handleMotion = (e: DeviceMotionEvent) => {
      if (!gravityRef.current) return
      const acc = e.accelerationIncludingGravity
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return

      const now = performance.now()
      const prev = lastAccelRef.current
      lastAccelRef.current = { x: acc.x, y: acc.y, z: acc.z, t: now }
      if (!prev || now - prev.t < 180) return

      const dx = acc.x - prev.x
      const dy = acc.y - prev.y
      const dz = acc.z - prev.z
      const mag = Math.hypot(dx, dy, dz)

      // When phone is shaken above threshold, toss stickers with elastic impulse
      if (mag > 11) {
        const strength = Math.min(10, (mag - 10) * 0.75)
        bodiesRef.current.forEach((b) => {
          if (b.dragging) return
          b.vx += (-dx * 0.45 + (Math.random() - 0.5) * strength)
          b.vy += (dy * 0.45 - strength * 0.7)
          b.va += (Math.random() - 0.5) * 10
        })
      }
    }

    window.addEventListener("deviceorientation", handleOrientation, true)
    window.addEventListener("devicemotion", handleMotion, true)
    return () => {
      window.removeEventListener("deviceorientation", handleOrientation, true)
      window.removeEventListener("devicemotion", handleMotion, true)
    }
  }, [])

  // Main 60fps physics loop
  React.useEffect(() => {
    let rafId = 0
    let lastTs = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(2.2, (now - lastTs) / 16.667)
      lastTs = now

      const tray = trayRef.current
      if (tray) {
        const w = tray.clientWidth
        const h = tray.clientHeight
        const tilt = tiltGravityRef.current
        const gx = gravityRef.current ? (tilt ? tilt.gx : 0) : 0
        const gy = gravityRef.current ? (tilt ? tilt.gy : 0.42) : 0
        const bodies = Array.from(bodiesRef.current.values())

        for (const b of bodies) {
          if (b.dragging) continue

          if (gravityRef.current) {
            b.vx += gx * dt
            b.vy += gy * dt
            b.vx *= Math.pow(0.985, dt)
            b.vy *= Math.pow(0.992, dt)
            b.va *= Math.pow(0.94, dt)
          } else {
            // Zero-G gentle drift & swirl
            b.vx += Math.sin(now * 0.001 + b.y * 0.05) * 0.02 * dt
            b.vy += Math.cos(now * 0.001 + b.x * 0.05) * 0.02 * dt
            b.vx *= Math.pow(0.994, dt)
            b.vy *= Math.pow(0.994, dt)
            b.va *= Math.pow(0.98, dt)
          }

          b.x += b.vx * dt
          b.y += b.vy * dt
          // Ragdoll sway follows horizontal speed
          b.angle += (b.va + b.vx * 0.25) * dt
          if (gravityRef.current) {
            b.angle *= Math.pow(0.96, dt)
          }

          // Floor & ceiling bounce
          const pad = 6
          if (b.y + b.radius > h - pad) {
            b.y = h - pad - b.radius
            b.vy = -b.vy * (gravityRef.current ? 0.48 : 0.78)
            b.vx *= 0.88
            if (Math.abs(b.vy) < 0.35 && gravityRef.current) b.vy = 0
          } else if (b.y - b.radius < pad) {
            b.y = pad + b.radius
            b.vy = -b.vy * 0.65
          }

          // Left & right wall bounce
          if (b.x - b.radius < pad) {
            b.x = pad + b.radius
            b.vx = -b.vx * 0.62
            b.va += b.vy * 0.05
          } else if (b.x + b.radius > w - pad) {
            b.x = w - pad - b.radius
            b.vx = -b.vx * 0.62
            b.va -= b.vy * 0.05
          }
        }

        // Soft sticker-to-sticker collision
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i]
            const b = bodies[j]
            const dx = b.x - a.x
            const dy = b.y - a.y
            const dist = Math.hypot(dx, dy) || 0.001
            const minDist = (a.radius + b.radius) * 0.88

            if (dist < minDist) {
              const overlap = (minDist - dist) * 0.5
              const nx = dx / dist
              const ny = dy / dist

              if (!a.dragging) {
                a.x -= nx * overlap
                a.y -= ny * overlap
                a.vx -= nx * 0.35
                a.vy -= ny * 0.35
              }
              if (!b.dragging) {
                b.x += nx * overlap
                b.y += ny * overlap
                b.vx += nx * 0.35
                b.vy += ny * 0.35
              }
            }
          }
        }

        // Apply GPU transforms directly to DOM nodes for silky 60fps
        for (const b of bodies) {
          const el = itemElsRef.current.get(b.id)
          if (!el) continue
          const scale = b.dragging ? 1.1 : 1
          el.style.transform = `translate3d(${b.x - b.radius}px, ${b.y - b.radius}px, 0) rotate(${b.angle.toFixed(1)}deg) scale(${scale})`
          el.style.zIndex = b.dragging ? "20" : "10"
        }
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  function handleBounceAll() {
    bodiesRef.current.forEach((b) => {
      b.vy = -7 - Math.random() * 4.5
      b.vx = (Math.random() - 0.5) * 6
      b.va = (Math.random() - 0.5) * 10
    })
  }

  function handleToggleGravity() {
    setGravityOn((prev) => {
      const next = !prev
      if (!next) {
        // Gentle lift-off when entering Zero-G
        bodiesRef.current.forEach((b) => {
          b.vy = -1.8 - Math.random() * 1.6
          b.vx = (Math.random() - 0.5) * 2.2
          b.va = (Math.random() - 0.5) * 2
        })
      }
      return next
    })
  }

  function handlePointerDown(
    e: React.PointerEvent<HTMLButtonElement>,
    item: TrayStickerItem
  ) {
    const body = bodiesRef.current.get(item.id)
    const tray = trayRef.current
    if (!body || !tray) return

    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)

    const rect = tray.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top

    body.dragging = true
    body.vx = 0
    body.vy = 0
    body.va = 0

    dragStateRef.current = {
      id: item.id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: px,
      lastY: py,
      lastTime: performance.now(),
      moved: false,
      offsetX: body.x - px,
      offsetY: body.y - py,
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const drag = dragStateRef.current
    const tray = trayRef.current
    if (!drag || !tray || drag.pointerId !== e.pointerId) return

    const body = bodiesRef.current.get(drag.id)
    if (!body) return

    const rect = tray.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    const now = performance.now()
    const dt = Math.max(8, now - drag.lastTime)

    if (
      !drag.moved &&
      Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6
    ) {
      drag.moved = true
    }

    const nextX = Math.max(
      body.radius + 4,
      Math.min(rect.width - body.radius - 4, px + drag.offsetX)
    )
    const nextY = Math.max(
      body.radius + 4,
      Math.min(rect.height - body.radius - 4, py + drag.offsetY)
    )

    body.vx = ((px - drag.lastX) / dt) * 14
    body.vy = ((py - drag.lastY) / dt) * 14
    body.x = nextX
    body.y = nextY
    // Natural ragdoll tilt while dragging
    body.angle = Math.max(-28, Math.min(28, body.vx * 1.8))

    drag.lastX = px
    drag.lastY = py
    drag.lastTime = now
  }

  function handlePointerUp(
    e: React.PointerEvent<HTMLButtonElement>,
    item: TrayStickerItem
  ) {
    const drag = dragStateRef.current
    if (!drag || drag.pointerId !== e.pointerId) return

    const body = bodiesRef.current.get(drag.id)
    if (body) {
      body.dragging = false
      // Clamp extreme flick speeds
      body.vx = Math.max(-18, Math.min(18, body.vx))
      body.vy = Math.max(-18, Math.min(18, body.vy))
      body.va = body.vx * 0.45
    }

    const wasTap = !drag.moved
    dragStateRef.current = null

    if (wasTap) {
      onTapSticker(item)
    }
  }

  return (
    <div
      ref={trayRef}
      style={{ height: trayHeight }}
      className={cn(
        "relative w-full overflow-hidden border-t bg-gradient-to-b from-muted/30 to-muted/10 select-none touch-none",
        className
      )}
    >
      {/* Subtle tiny controls top-right */}
      <div className="pointer-events-auto absolute top-2 right-2 z-30 flex items-center gap-1">
        <button
          type="button"
          onClick={handleToggleGravity}
          aria-label={gravityOn ? "Mode melayang (Zero-G)" : "Aktifkan gravitasi"}
          title={gravityOn ? "Zero-G" : "Gravitasi"}
          className={cn(
            "flex size-7 items-center justify-center rounded-full border backdrop-blur-md transition-colors active:scale-90",
            gravityOn
              ? "border-border/80 bg-background/75 text-muted-foreground hover:text-foreground"
              : "border-primary bg-primary text-primary-foreground"
          )}
        >
          <IconPlanet className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={handleBounceAll}
          aria-label="Lempar stiker"
          title="Lempar"
          className="flex size-7 items-center justify-center rounded-full border border-border/80 bg-background/75 text-muted-foreground backdrop-blur-md transition-colors hover:text-foreground active:scale-90"
        >
          <IconSparkles className="size-3.5" />
        </button>
      </div>

      {/* Draggable / Physics-driven Stickers */}
      {items.map((item) => (
        <button
          key={item.id}
          ref={(el) => {
            if (el) itemElsRef.current.set(item.id, el)
            else itemElsRef.current.delete(item.id)
          }}
          type="button"
          onPointerDown={(e) => handlePointerDown(e, item)}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => handlePointerUp(e, item)}
          onPointerCancel={(e) => handlePointerUp(e, item)}
          aria-label={`Stiker ${item.index}: ${item.label}`}
          style={{ width: size, height: size }}
          className="absolute top-0 left-0 flex cursor-grab items-center justify-center rounded-xl p-0.5 will-change-transform active:cursor-grabbing"
        >
          <span className="pointer-events-none absolute -top-0.5 -left-0.5 z-10 flex size-4.5 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-bold text-white shadow-sm ring-1 ring-white dark:bg-white dark:text-zinc-950 dark:ring-zinc-900">
            {item.index}
          </span>
          {item.src ? (
            <img
              src={item.src}
              alt={item.label}
              draggable={false}
              className="pointer-events-none size-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.22)]"
            />
          ) : (
            <span className="pointer-events-none text-3xl">
              {item.fallbackEmoji}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
