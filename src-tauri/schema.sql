-- Snappy Food SQLite Schema
PRAGMA foreign_keys = ON;

-- 1. Tabel catatan sesi makan (menyimpan foto asli)
CREATE TABLE IF NOT EXISTS meals (
    id                  TEXT PRIMARY KEY,
    date                TEXT NOT NULL,              -- YYYY-MM-DD
    time                TEXT NOT NULL,              -- HH:mm
    meal_type           TEXT NOT NULL CHECK (
                            meal_type IN (
                                'sarapan', 'makan_siang', 'makan_malam',
                                'camilan', 'dessert', 'minuman',
                                'coffeeshop', 'restoran', 'jajan_malam'
                            )
                        ),
    title               TEXT NOT NULL,
    location            TEXT,
    mood                TEXT CHECK (
                            mood IN ('enak_banget', 'bikin_nagih', 'lumayan', 'biasa_aja')
                        ),
    original_photo_path TEXT,                       -- path ke file foto asli di AppData
    note                TEXT,
    created_at          TEXT NOT NULL,              -- ISO 8601
    updated_at          TEXT NOT NULL               -- ISO 8601
);

CREATE INDEX IF NOT EXISTS idx_meals_date ON meals(date);
CREATE INDEX IF NOT EXISTS idx_meals_type ON meals(meal_type);

-- 2. Tabel objek makanan hasil crop & hapus background (stiker)
CREATE TABLE IF NOT EXISTS food_stickers (
    id                  TEXT PRIMARY KEY,
    meal_id             TEXT NOT NULL,
    name                TEXT NOT NULL,
    price               INTEGER NOT NULL DEFAULT 0, -- dalam Rupiah
    calories            INTEGER,                    -- estimasi kkal
    category            TEXT NOT NULL CHECK (
                            category IN ('makanan_utama', 'minuman', 'camilan', 'dessert', 'buah')
                        ),
    sticker_image_path  TEXT,                       -- path PNG stiker transparan di AppData
    bbox_x              REAL,                       -- koordinat crop relatif 0.0 - 1.0
    bbox_y              REAL,
    bbox_width          REAL,
    bbox_height         REAL,
    emoji               TEXT NOT NULL DEFAULT '🍽️',
    is_favorite         INTEGER NOT NULL DEFAULT 0, -- 0 = false, 1 = true
    note                TEXT,
    created_at          TEXT NOT NULL,              -- ISO 8601
    updated_at          TEXT NOT NULL,              -- ISO 8601
    FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_stickers_meal_id ON food_stickers(meal_id);
CREATE INDEX IF NOT EXISTS idx_stickers_category ON food_stickers(category);
CREATE INDEX IF NOT EXISTS idx_stickers_favorite ON food_stickers(is_favorite);

-- 3. Tabel pengaturan / target harian
CREATE TABLE IF NOT EXISTS app_settings (
    id                    INTEGER PRIMARY KEY CHECK (id = 1),
    daily_budget          INTEGER NOT NULL DEFAULT 120000,
    daily_calorie_target  INTEGER NOT NULL DEFAULT 2100,
    currency              TEXT NOT NULL DEFAULT 'IDR',
    auto_remove_bg        INTEGER NOT NULL DEFAULT 1
);

INSERT OR IGNORE INTO app_settings (id, daily_budget, daily_calorie_target, currency, auto_remove_bg)
VALUES (1, 120000, 2100, 'IDR', 1);
