# Виртуальный депутат (Next.js)

Минималистичный веб‑клиент и API для ИИ‑ассистента депутата/граждан:
- Гостевой вход без сохранения истории.
- Пользовательский вход с регистрацией, хранение вопросов/ответов в SQLite и поиск по ним.
- Легкая миграция на MySQL через Prisma (смена провайдера и миграция).

## Запуск локально
0. Node.js 20 (например 20.11.1). Если стоит 22/24 — Prisma выдаёт `Schema engine error`.  
   ```bash
   nvm use   # подхватит версию из .nvmrc
   # или установите: nvm install 20
   ```
1. Установите зависимости (нужен интернет):
   ```bash
   npm install
   ```
2. Скопируйте `.env.example` в `.env` и задайте переменные:
   - `DATABASE_URL=file:./dev.db`
   - `AUTH_SECRET=<случайная_строка>`
   - `OPENAI_API_KEY=<ваш ключ OpenAI>`
3. Выполните миграцию Prisma и сгенерируйте клиент:
   ```bash
   npx prisma migrate dev --name init
   ```
4. Запустите dev-сервер:
   ```bash
   npm run dev
   ```
5. Откройте http://localhost:3000.

## Структура
- `src/app/page.tsx` — главная с выбором гостя/пользователя.
- `src/app/register`, `src/app/login` — формы регистрации/входа.
- `src/app/chat` — чат с виртуальным депутатом.
- `src/app/api/*` — API для регистрации, логина, сессии, чата, истории, поиска.
- `prisma/schema.prisma` — схема БД (по умолчанию SQLite).
- `src/lib/auth.ts` — cookie‑сессии на основе JWT (jose).
- `src/lib/openai.ts` — клиент OpenAI.

## Миграция на MySQL
1. В `prisma/schema.prisma` смените `provider = "sqlite"` на `provider = "mysql"`.
2. Обновите `.env`:
   ```
   DATABASE_URL="mysql://user:password@localhost:3306/deputat"
   ```
3. Пересоздайте Prisma клиент и миграции:
   ```bash
   npx prisma migrate dev --name switch-to-mysql
   ```
4. Приложение продолжит работать без изменений кода.

## Поведение
- Гость (`/chat?mode=guest`): запросы уходят в OpenAI, ничего не пишется в БД.
- Пользователь: после регистрации/логина создаётся httpOnly cookie; вопросы и ответы пишутся в `ChatRecord`, доступны история и поиск.
- Модель OpenAI берётся из `OPENAI_MODEL` (если задана) иначе `gpt-3.5-turbo`.
- Тема и язык (RU/KZ/EN) переключаются в верхней панели, сохраняются в `localStorage`.

## Замечания
- Для продакшена замените `AUTH_SECRET` на длинную случайную строку.
- Добавьте HTTPS и более надёжную аутентификацию, если требуется.
- Tailwind настроен для простого светлого интерфейса.
# vrdiputate
