# lab-05: автентифікація

## Склад команди та ролі

- Ослам Ярослав Романович - автор

## Що зроблено

- Схема: `User`, `RefreshToken`, `Role`, міграція `auth`. Сиди додають двох користувачів
  (`student@example.com`, `other@example.com`, пароль `eventhub-demo-2026`).
- `/auth/register`, `/auth/login`: Argon2id (64 МБ, 3 проходи), пошта до нижнього регістру,
  унікальність у базі (`P2002` -> 409), однакова відповідь і однаковий час для обох помилок входу.
- Пара токенів: access (JWT, 15 хв, лише `sub` і `role`) у тілі, refresh (32 випадкові байти,
  у базі лише sha256) у cookie `HttpOnly; SameSite=Strict; Path=/auth`.
- `JwtAuthGuard`, `@CurrentUser()`, `/auth/me` через `toUserDto`.
- Ротація з виявленням повтору: `usedAt`, `updateMany` з умовою `usedAt: null`, відкликання сімейства.
- Фронтенд: проксі Vite з `cookiePathRewrite`, access у пам'яті, автооновлення при 401
  (одне оновлення на всі запити), `/login`, `/me`, `RequireAuth`, кнопка виходу в шапці.
- Домашнє: `/auth/logout-all`; `Order.userId` і `/orders` (чуже замовлення - 404);
  ADR-005: [де зберігати access-токен](../adr/0005-access-token-storage.md).

## Головна перевірка (контрольна точка 5)

```
# 1. Вхід
{"accessToken": "eyJhbGciOiJIUzI1NiIsInR5…", "user": {"id": "ddee529f-5715-4921-8cbe-f5a778ab8a30", "email": "student@example.com", "role": "USER", "createdAt": "2026-12-21T11:57:28.427Z"}}

# 3. Законне оновлення
{"accessToken": "eyJhbGciOiJIUzI1NiIsInR5…", "user": {"id": "ddee529f-5715-4921-8cbe-f5a778ab8a30", "email": "student@example.com", "role": "USER", "createdAt": "2026-12-21T11:57:28.427Z"}}

# 4. "Зловмисник" пред'являє старий токен
HTTP/1.1 401 Unauthorized
Content-Type: application/problem+json; charset=utf-8
{"type":"/errors/invalid-refresh-token","title":"Сесія завершена, увійдіть знову","status":401,"instance":"/auth/refresh"}

# 5. Законний користувач теж вилетів
HTTP/1.1 401 Unauthorized
Content-Type: application/problem+json; charset=utf-8
{"type":"/errors/invalid-refresh-token","title":"Сесія завершена, увійдіть знову","status":401,"instance":"/auth/refresh"}
```

Термінал бекенду після кроку 4:

```
[11:57:29.089] WARN (2852): refresh token reuse detected {"reqId":"4fc951e6-8fa7-4136-a317-b760d7600859","context":"TokenService","familyId":"57822011-6a0d-4e92-818f-257f34b95db3"}
```

Усі токени одного сімейства після цього мають `revoked = t`.

## Відступи від методички

- `/auth/me` у клієнті повторюється після оновлення токена. Методичка пропускає всі `/auth/*`,
  але тоді `/auth/me` із протермінованим токеном ніколи б не відновився. Не повторюються лише
  `login`, `register`, `refresh`, `logout`.
- Якщо поки запит летів токен уже оновили, клієнт повторює запит без другого `refresh`:
  інакше п'ять одночасних 401 давали три оновлення замість одного.
- Оновлення йде під замком `navigator.locks`: дві вкладки не змагаються за один refresh-токен (ADR-005).
- Алгоритм підпису прибитий (`HS256`) і при видачі, і при перевірці.
- `quietReqLogger: true` у pino: інакше кожен рядок логу тягне весь `req`, і попередження
  про повтор не вміщається в один рядок.
- `refresh` повертає той самий `AuthResponse`, що й вхід, не лише `accessToken`.

## Вихід з усіх пристроїв: чому access діє ще до 15 хвилин

`JwtAuthGuard` перевіряє лише підпис і термін, у базу не ходить. Відкликати можна refresh-токени
(вони в базі), а access-токен, що вже виданий, відкликати нікуди. Для каталогу й перегляду
замовлень це прийнятно. Для оплат ні: там або коротший токен, або перевірка в базі (ADR-005).

## Відомі обмеження

- `/auth/register` відповідає 409 на зайняту пошту, тож за ним можна дізнаватись, які адреси
  зареєстровані. Прибирається лише підтвердженням пошти листом.
- Обмеження кількості спроб входу немає.
- Прострочені refresh-токени з бази не прибираються.
