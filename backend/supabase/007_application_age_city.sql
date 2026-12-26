-- Возраст и город в заявке с сайта. Повторный запуск безопасен.
-- NULL у заявок, отправленных до появления этих полей.

ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "age"  INTEGER;
ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "city" TEXT;

-- Чтобы Data API сразу увидел новые колонки.
NOTIFY pgrst, 'reload schema';
