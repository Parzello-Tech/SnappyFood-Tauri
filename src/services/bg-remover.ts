import type { BoundingBox } from "@/types/food"

export const BG_REMOVER_BASE_URL = "https://itsprzvl-bgremover.hf.space"

export interface BgRemoverOptions {
  modelLabel?:
    | "Cepat (512px — Rekomendasi CPU)"
    | "Detail Tinggi (1024px)"
  bgLabel?: "Transparan" | "Putih Bersih (Marketplace)" | "Warna Kustom"
  customColor?: string
  outputFormatLabel?: "WebP (Ukuran Kecil)" | "PNG (Lossless)"
  webpQuality?: number
  threshold?: number
  featherPx?: number
  decontaminate?: boolean
  autoCrop?: boolean
  cropPadding?: number
  splitObjects?: boolean
  minObjectArea?: number
}

export interface CutoutObject {
  cutoutUrl: string
  caption?: string
  bbox?: BoundingBox
}

export interface BgRemoverResult {
  stickers: CutoutObject[]
  objectCount: number
  status?: string
  usedFallback: boolean
  errorMessage?: string
}

interface GradioFileItem {
  path?: string
  url?: string
  orig_name?: string
}

interface GradioGalleryItem {
  image?: { url?: string; path?: string }
  caption?: string
}

/**
 * Resize large photos slightly before upload so CPU inference & upload stay fast.
 */
async function resizeDataUrlToBlob(
  dataUrl: string,
  maxSize = 1280
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      let { width, height } = img
      if (width > maxSize || height > maxSize) {
        const scale = maxSize / Math.max(width, height)
        width = Math.round(width * scale)
        height = Math.round(height * scale)
      }
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        reject(new Error("Canvas context unavailable"))
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error("Gagal mengonversi gambar"))
        },
        "image/jpeg",
        0.88
      )
    }
    img.onerror = () => reject(new Error("Gagal memuat gambar untuk diproses"))
    img.src = dataUrl
  })
}

async function urlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Gagal mengunduh hasil stiker (${res.status})`)
  }
  const blob = await res.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result)
      else reject(new Error("Gagal membaca hasil gambar"))
    }
    reader.onerror = () => reject(new Error("Gagal membaca blob gambar"))
    reader.readAsDataURL(blob)
  })
}

/**
 * Parse Gradio SSE stream response text from GET /gradio_api/call/remove_bg/{event_id}
 */
function parseSseResult(sseText: string): unknown[] {
  const lines = sseText.split(/\r?\n/)
  let lastEvent = ""
  for (const line of lines) {
    if (line.startsWith("event:")) {
      lastEvent = line.slice(6).trim()
    } else if (line.startsWith("data:")) {
      const payloadStr = line.slice(5).trim()
      if (lastEvent === "error") {
        throw new Error(payloadStr || "Server BG Remover mengembalikan error")
      }
      if (lastEvent === "complete") {
        const parsed = JSON.parse(payloadStr)
        if (Array.isArray(parsed)) return parsed
        throw new Error("Format response API tidak sesuai")
      }
    }
  }
  throw new Error("Response selesai tanpa event complete")
}

/**
 * Local center-crop fallback when offline or if the Hugging Face Space is unreachable.
 */
export function createLocalCroppedSticker(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const size = Math.min(img.width, img.height)
      const sx = Math.max(0, (img.width - size) / 2)
      const sy = Math.max(0, (img.height - size) / 2)

      const outSize = 360
      const canvas = document.createElement("canvas")
      canvas.width = outSize
      canvas.height = outSize
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        resolve(dataUrl)
        return
      }

      const r = outSize * 0.22
      ctx.beginPath()
      ctx.roundRect(0, 0, outSize, outSize, r)
      ctx.closePath()
      ctx.clip()

      ctx.drawImage(img, sx, sy, size, size, 0, 0, outSize, outSize)
      resolve(canvas.toDataURL("image/png"))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

/**
 * Call Hugging Face Space `itsprzvl/BGRemover` Gradio REST API:
 *   1. POST /gradio_api/upload
 *   2. POST /gradio_api/call/remove_bg
 *   3. GET  /gradio_api/call/remove_bg/{event_id}
 */
export async function removeFoodBackground(
  originalDataUrl: string,
  options: BgRemoverOptions = {}
): Promise<BgRemoverResult> {
  const {
    modelLabel = "Cepat (512px — Rekomendasi CPU)",
    bgLabel = "Transparan",
    customColor = "#FFF7ED",
    outputFormatLabel = "WebP (Ukuran Kecil)",
    webpQuality = 85,
    threshold = 0.5,
    featherPx = 1,
    decontaminate = true,
    autoCrop = true,
    cropPadding = 8,
    splitObjects = true,
    minObjectArea = 2.0,
  } = options

  try {
    // Step 1: Upload photo
    const blob = await resizeDataUrlToBlob(originalDataUrl)
    const formData = new FormData()
    formData.append("files", blob, "food.jpg")

    const uploadRes = await fetch(`${BG_REMOVER_BASE_URL}/gradio_api/upload`, {
      method: "POST",
      body: formData,
    })
    if (!uploadRes.ok) {
      throw new Error(`Upload gagal (${uploadRes.status})`)
    }
    const uploadedPaths = (await uploadRes.json()) as string[]
    const serverPath = uploadedPaths?.[0]
    if (!serverPath) {
      throw new Error("Path file upload kosong")
    }

    // Step 2: Queue remove_bg inference
    const callRes = await fetch(
      `${BG_REMOVER_BASE_URL}/gradio_api/call/remove_bg`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: [
            { path: serverPath, meta: { _type: "gradio.FileData" } },
            modelLabel,
            bgLabel,
            customColor,
            outputFormatLabel,
            webpQuality,
            threshold,
            featherPx,
            decontaminate,
            autoCrop,
            cropPadding,
            splitObjects,
            minObjectArea,
          ],
        }),
      }
    )
    if (!callRes.ok) {
      throw new Error(`Request remove_bg gagal (${callRes.status})`)
    }
    const callJson = (await callRes.json()) as { event_id?: string }
    const eventId = callJson.event_id
    if (!eventId) {
      throw new Error("event_id tidak diterima dari server")
    }

    // Step 3: Fetch SSE result
    const sseRes = await fetch(
      `${BG_REMOVER_BASE_URL}/gradio_api/call/remove_bg/${encodeURIComponent(eventId)}`
    )
    if (!sseRes.ok) {
      throw new Error(`Gagal mengambil hasil (${sseRes.status})`)
    }
    const sseText = await sseRes.text()
    const output = parseSseResult(sseText)

    const gallery = Array.isArray(output[0])
      ? (output[0] as GradioGalleryItem[])
      : []
    const files = Array.isArray(output[1])
      ? (output[1] as GradioFileItem[])
      : []
    const objectCount = typeof output[2] === "number" ? output[2] : files.length
    const status = typeof output[4] === "string" ? output[4] : undefined
    const rawBboxes = Array.isArray(output[5])
      ? (output[5] as Array<Partial<BoundingBox>>)
      : []

    const fileUrls = files
      .map((f) => {
        if (f.url) return f.url
        if (f.path) {
          return `${BG_REMOVER_BASE_URL}/gradio_api/file=${f.path}`
        }
        return null
      })
      .filter((u): u is string => Boolean(u))

    if (fileUrls.length === 0) {
      throw new Error("Tidak ada objek makanan yang terdeteksi")
    }

    // Download each cutout into data URL so SQLite can persist locally
    const stickers: CutoutObject[] = await Promise.all(
      fileUrls.map(async (url, idx) => {
        const b = rawBboxes[idx]
        const bbox: BoundingBox | undefined =
          b &&
          typeof b.x === "number" &&
          typeof b.y === "number" &&
          typeof b.width === "number" &&
          typeof b.height === "number"
            ? { x: b.x, y: b.y, width: b.width, height: b.height }
            : undefined
        return {
          cutoutUrl: await urlToDataUrl(url),
          caption: gallery[idx]?.caption ?? `Objek ${idx + 1}`,
          bbox,
        }
      })
    )

    return {
      stickers,
      objectCount: objectCount || stickers.length,
      status,
      usedFallback: false,
    }
  } catch (err) {
    const fallbackUrl = await createLocalCroppedSticker(originalDataUrl)
    return {
      stickers: [{ cutoutUrl: fallbackUrl, caption: "Objek 1 (crop lokal)" }],
      objectCount: 1,
      usedFallback: true,
      errorMessage: err instanceof Error ? err.message : String(err),
    }
  }
}
