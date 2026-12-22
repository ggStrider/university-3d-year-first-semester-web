# EventHub

Навчальний проєкт курсу веб-технології та веб-дизайн: портал продажу квитків на події (EventHub).

Стан після **лабораторної № 4**: каталог на TanStack Query з фільтрами в URL, гортанням,
пошуком і обраним. Для фронтенду в `apps/web/.env.local` потрібно `VITE_API_URL=http://127.0.0.1:3000`
(мок Prism не знає про пошук і обране так, як справжній бекенд).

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
│   ├── web/               React 19 + TypeScript + Vite, каталог подій
│   └── api-gateway/       NestJS 11: каталог подій (/events), /health
├── packages/
│   ├── config/            спільні tsconfig і eslint
│   └── contracts/         openapi.yaml, згенеровані типи й Zod-схеми (збирається в dist)
└── docs/adr/              архітектурні рішення
```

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
VITE_API_URL=http://127.0.0.1:3000   # було :4010 (Prism)
```

Налаштування бекенду (порт, CORS, рівень логів) — `apps/api-gateway/.env.example`;
обов'язковий лише `DATABASE_URL`.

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
