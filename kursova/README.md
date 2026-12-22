# Запис на консультації викладачів

Курсовий проєкт: студент обирає вільний слот викладача та записується на нього. Два записи на один слот неможливі.

## Стек
TypeScript, React, Vite, Fastify, PostgreSQL, Docker Compose, GitHub Actions.

## Запуск
1. `cp .env.example .env` і змініть значення (пароль БД без спецсимволів).
2. `docker compose up --build`
3. Відкрийте http://localhost:3000

Тестові акаунти (лише для розробки, пароль password123): admin@example.com, teacher1@example.com, student1@example.com.

## Структура
- `src/features/` — auth, slots, bookings, admin
- `web/` — клієнт
- `db/` — SQL-міграції
- `test/` — модульні, конкурентний і наскрізний тести
- `docs/` — ADR, резервне копіювання, план запиту

## Команди
`npm run lint`, `npm run typecheck`, `npm test` (потрібна база), `npm run types` (типи з `openapi.json`).

## Робоча версія
Ще не розгорнуто.
