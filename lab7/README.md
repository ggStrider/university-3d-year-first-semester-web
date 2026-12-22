# EventHub

Навчальний проєкт курсу веб-технології та веб-дизайн: портал продажу квитків на події (EventHub).

Стан після **лабораторної № 7**: резерв місць із TTL, ідемпотентне створення замовлення,
скасування, фоновий прибиральник, карта місць на фронтенді. Подробиці в `docs/pr/lab-07.md`
і `docs/adr/0007-seat-hold-concurrency.md`. У `.env` додались `ORDER_HOLD_MINUTES`,
`SWEEPER_ENABLED`, `SWEEPER_BATCH`. Перевірка гонки: `pnpm --filter @eventhub/api-gateway race:test`.

Стан після **лабораторної № 6**: ролі, перевірка власника події, кабінет організатора
і вхід через Google (OpenID Connect з PKCE, state, nonce), див. розділ «Авторизація».

Стан після **лабораторної № 5**: реєстрація, вхід, захищені маршрути й автоматичне
оновлення сесії (Argon2id, пара access/refresh-токенів, ротація з виявленням повтору).
Бекенду тепер потрібен `JWT_ACCESS_SECRET`, а фронтенд ходить на API через проксі Vite
(`VITE_API_URL=/api`), див. розділ «Автентифікація».

Стан після **лабораторної № 4**: каталог на TanStack Query з фільтрами в URL, гортанням,
пошуком і обраним. Для фронтенду в `apps/web/.env.local` тоді потрібно було `VITE_API_URL=http://127.0.0.1:3000`
(мок Prism не знає про пошук і обране так, як справжній бекенд); з лаби 5 це `/api`.

Стан після **лабораторної № 3**: каталог зберігається в PostgreSQL через Prisma.

Стан після **лабораторної № 2**: бекенд `api-gateway` реалізує контракт із
лабораторної № 1 (шари каталогу, валідація за Zod-схемами, курсорна пагінація,
помилки у форматі `problem+json`, структуровані логи з `x-request-id`), а
фронтенд перемикається з мок-сервера на цей бекенд зміною одного рядка
в `apps/web/.env.local`.

---

## Проєкт містить

```
eventhub/
├── apps/
│   ├── web/               React 19 + TypeScript + Vite, каталог подій, вхід
│   └── api-gateway/       NestJS 11: /events, /auth, /orders, /health
├── packages/
│   ├── config/            спільні tsconfig і eslint
│   └── contracts/         openapi.yaml, згенеровані типи й Zod-схеми (збирається в dist)
└── docs/adr/              архітектурні рішення
```

### Що додано в лабораторній № 5

| Файл / папка                                                              | Крок |
| ------------------------------------------------------------------------- | ---- |
| `prisma/schema.prisma`: `User`, `RefreshToken`, `Role`, міграція `auth`   | 1    |
| `apps/api-gateway/src/auth/` - реєстрація, вхід, токени, guard            | 2-5  |
| `apps/api-gateway/src/orders/` - замовлення користувача (домашнє)         | ДЗ   |
| `apps/web/src/api/token.ts`, `client.ts` - токен у пам'яті, автооновлення | 6    |
| `apps/web/src/features/auth/` - `/login`, `/me`, `RequireAuth`            | 6    |
| `apps/web/vite.config.ts`: проксі `/api` з `cookiePathRewrite`            | 6    |
| `docs/adr/0005-access-token-storage.md`                                   | ДЗ   |

### Що додано в лабораторній № 2

| Файл / папка                                                           | Крок |
| ---------------------------------------------------------------------- | ---- |
| `packages/contracts`: збірка в CommonJS (`dist/`), `src/schemas.ts` (Zod) | 1    |
| `apps/api-gateway/src/catalog/` — репозиторій, сервіс, контролер, курсор  | 2, 4 |
| `apps/api-gateway/src/common/validation/` — Zod-pipe                      | 3    |
| `apps/api-gateway/src/common/problem/` — доменні помилки, `problem+json`  | 5    |
| `apps/api-gateway/src/config/env.ts`, логер `nestjs-pino` в `app.module`  | 6    |
| `turbo.json`: `dev` залежить від `^build`                                 | 1    |

### Що додано в лабораторній № 1

| Файл / папка                                                     | Крок лабораторної |
| ---------------------------------------------------------------- | ----------------- |
| `pnpm-workspace.yaml` (workspace, `allowBuilds`, `engineStrict`) | крок 1            |
| кореневий `package.json`                                         | крок 1            |
| `turbo.json`                                                     | крок 1            |
| `packages/contracts/` (OpenAPI + згенеровані типи)               | кроки 2–3         |
| `apps/web/.env.example` (а `.env.local` створює кожен сам)       | крок 5            |
| `docs/adr/0001-cursor-pagination.md`                             | крок 6            |

---

## Як влаштований репозиторій

**`apps/`** — те, що **запускається**. Кожна папка має власний життєвий цикл,
власні залежності, а з тижня 12 — власний Dockerfile. Межі папок тут навмисно
збігаються з межами майбутніх сервісів: у тижні 10 моноліт розпилюється саме
по цих лініях.

**`packages/`** — те, що **імпортується**. Саме по собі не запускається ніколи.
Головне правило: граф залежностей спрямований від `apps/` до `packages/`
і ніколи навпаки.

**`packages/contracts`** — вершина цього графа.
Від нього залежать усі, він не залежить ні від кого. Якщо колись захочеться
додати туди залежність на інший пакет — це сигнал, що в контракт кладуть
щось зайве.

**`docs/adr/`** — рішення, які потім буде дорого змінити. Пишуться **до**
реалізації. Правила — у `docs/adr/README.md`.

---

## Передумови

```bash
node --version    # v24.20.0 або новіше в лінії 24
pnpm --version    # 11.x
```

Версія Node не довільна: `@stoplight/prism-cli` вимагає щонайменше 24.18.0,
тому лінія 22 не підходить узагалі, а Current-гілка (25, 27) заборонена
в `engines`. Перевірка блокуюча — на невідповідній версії `pnpm install`
завершиться помилкою `ERR_PNPM_UNSUPPORTED_ENGINE`.

### Перемикання версії Node

У корені лежать `.nvmrc` і `.node-version` зі значенням `24.20.0`.

| Інструмент                  | Команда                                       | Читає файл версії |
| --------------------------- | --------------------------------------------- | ----------------- |
| fnm (рекомендовано, усі ОС) | `fnm install && fnm use`                      | так               |
| nvm (Linux, macOS)          | `nvm install && nvm use`                      | так               |
| Volta                       | перемикає сам                                 | так               |
| **nvm-windows**             | `nvm install 24.20.0`, далі `nvm use 24.20.0` | **ні**            |

nvm-windows не читає `.nvmrc` і вимагає повний номер версії. Якщо ви
на Windows, простіше поставити fnm:

```powershell
winget install Schniz.fnm
fnm install
fnm use
node -v          # перевірте результат, а не відсутність помилки
```

**Перевіряйте `node -v` після перемикання.** nvm-windows на `nvm use` без
аргументу мовчки нічого не робить, і легко піти далі на старій версії.

Якщо pnpm немає:

```bash
corepack enable
corepack prepare pnpm@11 --activate
```

Windows: працюйте у WSL2 або Git Bash і одразу виконайте
`git config --global core.autocrlf input`.

---

## База даних

```bash
docker compose up -d db
docker compose ps                  # дочекатися healthy

pnpm install
cp apps/api-gateway/.env.example apps/api-gateway/.env
pnpm contracts

pnpm --filter @eventhub/api-gateway db:reset   # міграції + сиди з нуля
```

| Команда (`pnpm --filter @eventhub/api-gateway ...`) | Що робить |
| --- | --- |
| `db:migrate` | нова міграція під час розробки |
| `db:deploy` | застосувати наявні міграції |
| `db:seed` | сиди, можна запускати повторно |
| `db:bench` / `db:bench -- --clean` | 100 000 тестових подій / прибрати їх |

Тепер `apps/api-gateway/.env` обов'язковий: без `DATABASE_URL` бекенд не стартує.

---

## Автентифікація

Перед першим запуском бекенду потрібен справжній секрет підпису. Хто його знає, той підпише
токен від імені будь-якого користувача, тому він лежить лише в `.env` (у git не потрапляє):

```bash
cp apps/api-gateway/.env.example apps/api-gateway/.env
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
# результат вставити в JWT_ACCESS_SECRET у apps/api-gateway/.env
```

Значення `change-me-...` із прикладу бекенд приймає, але лише поза продакшном.

`argon2` - нативний модуль, тому в `pnpm-workspace.yaml` для нього стоїть `allowBuilds: argon2: true`.

Після `db:reset` у базі є користувачі `student@example.com` (USER), `organizer@example.com`,
`organizer2@example.com` (ORGANIZER) і `admin@example.com` (ADMIN), пароль усіх `eventhub-demo-2026`.
Замовлення є у `student@` і `organizer@`.

Фронтенд ходить на API через проксі Vite (`/api` -> `http://127.0.0.1:3000`). Без нього refresh-cookie
з `SameSite=Strict` не надсилається (`localhost:5173` і `127.0.0.1:3000` для браузера різні сайти),
і після F5 користувача викидає з системи. У `apps/web/.env.local` має бути `VITE_API_URL=/api`.

Швидка перевірка в bash:

```bash
curl -i -X POST http://127.0.0.1:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"nobody@example.com","password":"whatever"}'      # 401, те саме тіло, що й для невірного пароля
curl -i http://127.0.0.1:3000/auth/me                            # 401 application/problem+json
```

---

## Авторизація

| Рівень               | Хто перевіряє                    | Відмова |
| -------------------- | -------------------------------- | ------- |
| Чи ви увійшли        | `JwtAuthGuard`                   | 401     |
| Чи дозволено ролі    | `FreshRoleGuard` + `RolesGuard`  | 403     |
| Чи ваш це запис      | власник у `WHERE`                | 404     |

Вхід через Google необов'язковий: з порожніми `GOOGLE_*` все інше працює.

1. <https://console.cloud.google.com>: проєкт `eventhub-dev`, OAuth consent screen (External, Testing),
   у Test users додати свою пошту.
2. Credentials → OAuth client ID → Web application. Redirect URI:
   `http://localhost:5173/api/auth/google/callback`.
3. Client ID і secret записати в `apps/api-gateway/.env`, перезапустити бекенд.
4. Сайт відкривати саме як `http://localhost:5173`, не `127.0.0.1`.

Головна перевірка (організатор 1 змінює подію організатора 2, очікується 404):

```bash
TOKEN=$(curl -s -X POST http://127.0.0.1:3000/auth/login -H "Content-Type: application/json" \
  -d '{"email":"organizer@example.com","password":"eventhub-demo-2026"}' | jq -r .accessToken)
curl -i -X PATCH http://127.0.0.1:3000/organizer/events/018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea8 \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"title":"hacked"}'
```

## Запуск

Усі команди запускаються **з кореня** репозиторію.

```bash
pnpm install

# фронтенду потрібна адреса API (Vite читає файл лише при старті)
cp apps/web/.env.example apps/web/.env.local

# згенерувати типи зі специфікації
# (обов'язково після клонування й після кожної зміни openapi.yaml;
#  src/generated/ у git не лежить)
pnpm contracts

# мок-сервер із контракту   → http://localhost:4010
pnpm mock

# фронтенд                  → http://localhost:5173
pnpm --filter web dev

# бекенд                    → http://localhost:3000/events
pnpm --filter @eventhub/api-gateway dev
```

Перемкнути фронтенд із мока на бекенд — один рядок у `apps/web/.env.local`
(після цього перезапустити Vite):

```bash
VITE_API_URL=/api   # проксі Vite на :3000; було :4010 (Prism)
```

Мок Prism про автентифікацію нічого не знає, тому для входу потрібен справжній бекенд.

Налаштування бекенду (порт, CORS, рівень логів) — `apps/api-gateway/.env.example`;
обов'язкові `DATABASE_URL` і `JWT_ACCESS_SECRET`.

Фронтенд і бекенд запускаються **незалежно**. Prism лишається еталоном:
ті самі запити на `:4010` і на `:3000` мають давати ту саму форму відповіді.

### Перевірка бекенду з curl

Кирилицю в рядку запиту кодуйте через `-G --data-urlencode` (так само робить
браузер). Сирі не-ASCII байти в URL відкидає ще HTTP-парсер Node — раніше, ніж
запит дійде до Nest, тож тіла `problem+json` ви не побачите:

```bash
curl -i -G --data-urlencode "city=Львів" http://127.0.0.1:3000/events
curl -i -G --data-urlencode "limit=потяг" http://127.0.0.1:3000/events      # 400
curl -i "http://127.0.0.1:3000/events?limit=2"                               # 200, x-request-id
```

## Перевірка живості

```bash
curl http://localhost:3000/health
# {"status":"ok","uptime":3.12,"version":"0.1.0"}
```

---

## VS Code

У репозиторії є `.vscode/settings.json` — він застосовується автоматично
при відкритті папки проєкту. Нічого налаштовувати вручну не треба.

Що він робить:

- **робить Git Bash терміналом за замовчуванням на Windows** — усі команди
  методички написані під Bash;
- **вмикає TypeScript із `node_modules`**, а не вбудований у VS Code, щоб
  редактор показував ті самі помилки, що й `pnpm typecheck`;
- ставить LF, форматування при збереженні й автовиправлення ESLint;
- виключає `node_modules` і `dist` з індексації, інакше пошук по монорепо
  стає марним.

При першому відкритті VS Code запропонує встановити рекомендовані розширення
(`.vscode/extensions.json`) — погодьтесь. Серед них розширення для OpenAPI:
воно підсвічує помилки в `openapi.yaml` прямо в редакторі.

> Якщо після відкриття проєкту в рядку стану видно версію TypeScript,
> відмінну від 5.9.3 — натисніть на неї та оберіть **Use Workspace Version**.

## Робота в команді

- Гілка на кожну лабораторну: `week-NN/<нік-автора>`.
- PR у `main`, рев'ю обов'язкове — читає інший учасник команди.
- Ролі змінюються щотижня: **автор / рев'ювер / інтегратор**.
- Кожне архітектурне рішення фіксується документом у `docs/adr/`.

## Корисні посилання

- Специфікація OpenAPI 3.1 — <https://spec.openapis.org/oas/v3.1.0>
- RFC 9457 (формат помилок) — <https://www.rfc-editor.org/rfc/rfc9457>
- Turborepo — <https://turborepo.com/docs>
- pnpm workspaces — <https://pnpm.io/workspaces>
