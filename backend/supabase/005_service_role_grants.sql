-- Права для серверного ключа (service_role).
--
-- В новых проектах Supabase таблицы, созданные через SQL, не получают права
-- для ролей Data API автоматически: даже secret key получал
-- "permission denied for table ...". Сайт ходит в базу только с secret key
-- (роль service_role), поэтому права выдаются только ей. anon и authenticated
-- прав не получают: публичный ключ не должен видеть ни одной таблицы.

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Таблицы, которые появятся позже, получат те же права.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO service_role;
