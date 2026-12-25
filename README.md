# 🍱 Snappy Food

Aplikasi jurnal makan harian yang fun berbasis **Tauri v2, Rust, SQLite, React 19, TypeScript, Tailwind CSS v4, dan shadcn/ui**.

Ambil foto makanan → foto asli tersimpan → background dihapus otomatis & setiap objek makanan dipisah jadi stiker → lengkapi nama, harga, kategori, dan kalori.

---

## Menjalankan Aplikasi

```bash
npm install
npm run tauri dev
```

Untuk build frontend saja:
```bash
npm run build
```

Untuk cek kompilasi Rust/Tauri:
```bash
cargo check --manifest-path src-tauri/Cargo.toml
```

---

## Penyimpanan Data (SQLite)

- **Database:** `AppData/snappy_food.db` (menggunakan `rusqlite` fitur `bundled`).
- **Skema:** lihat [src-tauri/schema.sql](src-tauri/schema.sql) (`meals`, `food_stickers`, `app_settings`).
- **Gambar fisik:** foto asli (`orig_<id>.*`) dan stiker hasil remove BG (`stk_<id>.*`) disimpan di `AppData/photos/`, sedangkan SQLite hanya menyimpan path-nya.
- Jika dibuka di browser biasa (tanpa runtime Tauri), aplikasi otomatis fallback ke `localStorage`.

---

## API Remove Background (`itsprzvl/BGRemover`)

Snappy Food menggunakan Hugging Face Space **[itsprzvl/BGRemover](https://huggingface.co/spaces/itsprzvl/BGRemover)** (Gradio 6, model **BiRefNet_lite ONNX CPU** + **Grounding DINO Tiny ONNX** untuk deteksi objek makanan/minuman AI 2 tahap, lisensi MIT).

- **Base URL:** `https://itsprzvl-bgremover.hf.space`
- **Endpoint utama:** `/remove_bg`
- **Implementasi di proyek:** [src/services/bg-remover.ts](src/services/bg-remover.ts)

### Alur REST API (3 Langkah)

1. **Upload foto lokal** — `POST /gradio_api/upload` (`multipart/form-data`, field `files`)
   ```bash
   curl -X POST https://itsprzvl-bgremover.hf.space/gradio_api/upload \
     -F "files=@food.jpg"
   ```
   Response:
   ```json
   ["/tmp/gradio/c35db0da.../food.jpg"]
   ```

2. **Kirim request proses** — `POST /gradio_api/call/remove_bg` (`application/json`)
   ```bash
   curl -X POST https://itsprzvl-bgremover.hf.space/gradio_api/call/remove_bg \
     -H "Content-Type: application/json" \
     -d '{
       "data": [
         { "path": "/tmp/gradio/c35db0da.../food.jpg", "meta": { "_type": "gradio.FileData" } },
         "Detail Tinggi (1024px)",
         "Transparan",
         "#FFF7ED",
         "WebP (Ukuran Kecil)",
         100, 0.5, 1, true, true, 8, true, 1.0,
         "Deteksi Makanan AI (Rekomendasi)", "food.", 0.45
       ]
     }'
   ```
   Response:
   ```json
   { "event_id": "bcc6e5ac1df342bebbc9dead3d21a78a" }
   ```

3. **Ambil hasil (SSE Stream)** — `GET /gradio_api/call/remove_bg/{event_id}`
   ```bash
   curl -N https://itsprzvl-bgremover.hf.space/gradio_api/call/remove_bg/bcc6e5ac1df342bebbc9dead3d21a78a
   ```
   Output pada `event: complete` → `data`:
   | Index | Nama | Tipe | Keterangan |
   | :--- | :--- | :--- | :--- |
   | `0` | `output_gallery` | `Array<{ image, caption }>` | Preview semua objek (caption + ukuran) |
   | `1` | `output_files` | `Array<{ path, url, orig_name }>` | **List file cutout stiker** (`.webp`/`.png`) |
   | `2` | `object_count` | `number` | Jumlah objek makanan terdeteksi |
   | `3` | `mask_file` | `{ path, url, orig_name }` | Alpha mask keseluruhan (`.png`) |
   | `4` | `status` | `string` | Ringkasan waktu proses, model, dan ukuran file |

### Parameter Input (`data[0..15]`)

| # | Parameter | Tipe | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `input_image` | `FileData` | *(wajib)* | Foto makanan atau produk |
| 2 | `model_label` | `string` | `"Detail Tinggi (1024px)"` | Pilihan lain: `"Cepat (512px — Rekomendasi CPU)"` |
| 3 | `bg_label` | `string` | `"Transparan"` | `"Transparan"`, `"Putih Bersih (Marketplace)"`, atau `"Warna Kustom"` |
| 4 | `custom_color` | `string` | `"#FFF7ED"` | Kode hex warna (jika `bg_label="Warna Kustom"`) |
| 5 | `output_format_label` | `string` | `"WebP (Ukuran Kecil)"` | Pilihan lain: `"PNG (Lossless)"` |
| 6 | `webp_quality` | `number` | `100` | `50–100` (berlaku untuk WebP, kompresi minimal) |
| 7 | `threshold` | `number` | `0.5` | `0.2–0.8` (ketajaman mask) |
| 8 | `feather_px` | `number` | `1` | `0–5` (kehalusan tepi dalam px) |
| 9 | `decontaminate` | `boolean` | `true` | Hapus halo sisa warna background |
| 10 | `auto_crop` | `boolean` | `true` | Potong otomatis ke area objek |
| 11 | `crop_padding` | `number` | `8` | `0–25` (margin auto-crop dalam `%`) |
| 12 | `split_objects` | `boolean` | `true` | Pisahkan beberapa objek jadi file stiker berbeda |
| 13 | `min_object_area` | `number` | `1.0` | `0.5–15.0` (batas minimum luas objek dalam `%`) |
| 14 | `split_mode_label` | `string` | `"Deteksi Makanan AI (Rekomendasi)"` | Pilihan lain: `"Mask Terpisah (Cepat)"` |
| 15 | `detect_prompt` | `string` | `"food."` | Prompt deteksi objek AI (`"food."`, `"drink."`, `"donut."`, dll.) |
| 16 | `detect_threshold` | `number` | `0.45` | `0.25–0.80` (sensitivitas deteksi objek AI) |

### Catatan Integrasi di Snappy Food
- Foto dikirim langsung pada **resolusi asli** tanpa diperkecil sebelum di-upload agar hasil potongan stiker tetap tajam.
- Jika API mendeteksi **lebih dari 1 objek** dalam 1 foto, form **Lengkapi Data** otomatis membuat 1 kartu input per objek lengkap dengan preview stiker masing-masing.
- Semua file stiker hasil API langsung diunduh menjadi data URL lalu disimpan permanen ke `AppData/photos/` lewat SQLite.
- Jika perangkat sedang **offline** atau Space tidak dapat dijangkau, aplikasi otomatis **fallback ke crop lokal** (Canvas) agar pencatatan tetap bisa dilanjutkan.
