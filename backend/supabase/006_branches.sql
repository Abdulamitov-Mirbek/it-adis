-- Филиалы школы. Управляются из админки (раздел «Филиалы»), показываются
-- на сайте: карта, контакты, футер. Повторный запуск безопасен.

CREATE TABLE IF NOT EXISTS "branches" (
  "id"        TEXT PRIMARY KEY,
  "city"      TEXT NOT NULL,
  "address"   TEXT NOT NULL,
  "name"      TEXT,
  "phone"     TEXT,
  "mapUrl"    TEXT,
  "lat"       DOUBLE PRECISION,
  "lon"       DOUBLE PRECISION,
  "order"     INTEGER NOT NULL DEFAULT 0,
  "isActive"  BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

-- Как и остальные таблицы: доступ только у сервера (service_role).
ALTER TABLE "branches" ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON "branches" TO service_role;

-- Первый филиал. Только в пустую таблицу, чтобы повторный запуск не вернул
-- филиал, который удалили в админке.
INSERT INTO "branches" ("id", "city", "address", "mapUrl", "lat", "lon", "order", "updatedAt")
SELECT 'manas-64-1', 'Бишкек', 'пр. Манаса 64/1', 'https://go.2gis.com/mo1pG', 42.880189, 74.588257, 1, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "branches");

-- Чтобы Data API сразу увидел новую таблицу.
NOTIFY pgrst, 'reload schema';
