# IT ADIS: Vercel + Supabase

Сайт теперь один проект Next.js на Vercel. Отдельного NestJS-сервера нет: маршруты `frontend/app/api/**` сами ходят в Supabase (код в `frontend/lib/server/`). Папка `backend/` больше не нужна для работы сайта. Из неё по-прежнему используются только SQL-файлы в `backend/supabase/`.

## Переменные окружения (Vercel → Project → Settings → Environment Variables)

Root Directory проекта: `frontend`.

| Переменная | Откуда взять | Секрет? |
|---|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → Data API → Project URL (`https://xxxx.supabase.co`) | нет, но без префикса `NEXT_PUBLIC_` |
| `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys → **secret** key (`sb_secret_…`), или старый `service_role` JWT. Вместо него можно задать `SUPABASE_SERVICE_ROLE_KEY` | **да**: обходит RLS, только для сервера |
| `JWT_SECRET` | сгенерировать: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. Не короче 32 символов | **да** |
| `JWT_EXPIRES_IN` | по желанию, срок жизни входа в админку: `8h` (по умолчанию), `30m`, `7d` | нет |
| `NEXT_PUBLIC_SITE_URL` | `https://itadis.kg`. Нужен для canonical/OpenGraph-ссылок, подставляется **при сборке** (после изменения нужен redeploy) | нет |

`BACKEND_API_URL` больше не используется, его можно удалить из настроек Vercel.

Никогда не заводите переменную с префиксом `NEXT_PUBLIC_` для ключа Supabase или `JWT_SECRET`: такие значения попадают в браузер.

## Новый проект Supabase: порядок настройки

1. Создайте проект в Supabase (регион поближе, например Frankfurt).
2. **SQL Editor** → по очереди вставьте и выполните:
   1. `backend/supabase/001_baseline.sql`: типы, `courses`, `applications`, `admin_users`
   2. `backend/supabase/002_admin_managed_content.sql`: `teachers`, `reviews`, `site_content`, `page_views`, поля `isRead`/`readAt`
   3. `backend/supabase/003_teacher_photos.sql`: колонка `teachers.photoUrl`
   4. `backend/supabase/004_vercel_storage_and_rls.sql`: публичный bucket `teacher-photos` (4 MB, JPEG/PNG/WebP), RLS на всех таблицах, строка `site_content`
   5. `backend/supabase/005_service_role_grants.sql`: права для secret key (роль `service_role`). В новых проектах Supabase без них сайт получает «permission denied for table»
   6. `backend/supabase/006_branches.sql`: таблица `branches` (филиалы, раздел «Филиалы» в админке)
   7. `backend/supabase/007_application_age_city.sql`: возраст и город в заявке
3. Скопируйте `SUPABASE_URL` и secret key в Vercel (см. таблицу) и в `frontend/.env.local` для запуска скриптов локально:
   ```
   SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_SECRET_KEY=sb_secret_...
   ```
4. Заполните данные и создайте админа (ниже).
5. Задайте `JWT_SECRET` и `NEXT_PUBLIC_SITE_URL` в Vercel и сделайте redeploy.

### Про RLS и bucket

Сайт работает только с secret key, который обходит RLS. Поэтому `004` включает RLS **без политик**: таблицы закрыты для всех, у кого есть публичный (anon/publishable) ключ, а сайту это не мешает. Для bucket политики тоже не нужны. Он публичный, поэтому фото открываются по прямой ссылке, а загружает и удаляет их только сервер с secret key.

## Начальные данные и админ

Скрипты на чистом Node (только `@supabase/supabase-js` и `bcryptjs` из `frontend/node_modules`), без NestJS. Запускаются из папки `frontend`. Переменные берутся из окружения или из `frontend/.env.local` / `frontend/.env`.

```bash
cd frontend
npm install

# Курсы, наставники, строка site_content, bucket teacher-photos.
# Можно запускать повторно: записи обновляются, дублей не будет.
npm run seed
# с фото наставника:
npm run seed -- --photo "Bayastan=../photos/bayastan.jpg"

# Админ: пароль спросят дважды (ввод скрыт), минимум 12 символов
npm run create-admin -- info@itadis.kg "Имя Фамилия"
# или сгенерировать пароль (покажется один раз):
npm run create-admin -- info@itadis.kg "Имя Фамилия" --generate
# сменить пароль/имя существующему админу:
npm run create-admin -- info@itadis.kg "Имя Фамилия" --update
```

Отзывы (`reviews`) не заполняются: на сайте их сейчас нигде не показывают, а в репозитории есть только шаблонные отзывы-заглушки. Добавить настоящие можно через `POST /api/admin/reviews`.

## Что важно знать

- **Лимиты запросов действуют внутри одного экземпляра функции.** Вход в админку ограничен 5 попытками в минуту, заявки 5 в час, аналитика 30 в минуту. Лимиты хранятся в памяти функции, а на Vercel экземпляров может быть несколько, и у каждого свой счётчик. От случайного флуда и простого скрипта это защищает, от распределённой атаки нет. Если понадобится строже, есть Vercel WAF rate limiting или общий счётчик в Upstash Redis.
- **Фото наставников до 4 MB.** Vercel не пропускает тело запроса больше 4.5 MB, поэтому лимит в админке, в API и в bucket — 4 MB.
- Если Supabase недоступен (или переменные не заданы), публичные разделы (курсы, наставники, статистика) показывают встроенные данные из `frontend/lib/server/fallback-data.ts`, а админка показывает ошибку «нет связи».
- Бесплатный проект Supabase засыпает после недели без запросов. Разбудить его можно в панели Supabase.
