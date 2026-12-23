import {
  IconCamera,
  IconCut,
  IconPhotoPlus,
  IconSparkles,
  IconTag,
} from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface QuickCaptureCardProps {
  onCaptureClick: () => void
  onUploadClick: () => void
  todayStickerCount: number
}

export function QuickCaptureCard({
  onCaptureClick,
  onUploadClick,
  todayStickerCount,
}: QuickCaptureCardProps) {
  return (
    <Card className="overflow-hidden border-amber-200/70 bg-gradient-to-br from-amber-50 via-orange-50/70 to-background py-0 shadow-xs dark:border-amber-900/50 dark:from-amber-950/30 dark:via-orange-950/20 dark:to-card">
      <CardContent className="flex flex-col gap-5 p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-amber-500 text-white hover:bg-amber-600 dark:bg-amber-600">
              <IconSparkles className="size-3.5" />
              Jurnal Makan Fun
            </Badge>
            <Badge variant="outline" className="bg-background/70">
              {todayStickerCount} stiker hari ini
            </Badge>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              Makan apa hari ini?
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Foto makananmu, hapus background otomatis, crop jadi stiker lucu,
              lalu beri nama & harga di tiap objek makanan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 rounded-full border bg-background/80 px-2.5 py-1 font-medium text-foreground">
              <IconCamera className="size-3.5 text-amber-600 dark:text-amber-400" />
              1. Foto Asli Tersimpan
            </span>
            <span aria-hidden="true">→</span>
            <span className="inline-flex items-center gap-1 rounded-full border bg-background/80 px-2.5 py-1 font-medium text-foreground">
              <IconCut className="size-3.5 text-orange-600 dark:text-orange-400" />
              2. Hapus BG & Crop
            </span>
            <span aria-hidden="true">→</span>
            <span className="inline-flex items-center gap-1 rounded-full border bg-background/80 px-2.5 py-1 font-medium text-foreground">
              <IconTag className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              3. Stiker + Nama & Harga
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-nowrap lg:flex-col xl:flex-row">
          <Button
            size="lg"
            onClick={onCaptureClick}
            className="flex-1 bg-amber-600 text-white shadow-sm hover:bg-amber-700 sm:flex-none dark:bg-amber-500 dark:hover:bg-amber-600"
          >
            <IconCamera className="size-4" />
            Ambil Foto
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={onUploadClick}
            className="flex-1 bg-background/80 sm:flex-none"
          >
            <IconPhotoPlus className="size-4" />
            Upload Galeri
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
