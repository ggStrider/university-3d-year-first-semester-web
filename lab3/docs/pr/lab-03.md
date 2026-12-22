# lab-03: каталог на PostgreSQL

## Склад команди та ролі

- Ослам Ярослав Романович - автор

## Що зроблено

- Prisma 6 + PostgreSQL 17, міграція `init`, ідемпотентні сиди (9 майданчиків, 10 подій, 801 місце).
- `EventRepository` переписаний на Prisma, контролер, сервіс і курсор без змін.
  `catalog/seed.ts` видалений, дані переїхали в `prisma/seed.ts`.
- Замовлення (`Order`, `OrderItem`) і звіт організатора `docs/sql/organizer-report.sql`.
  Окремий індекс не додавав: вистачає `OrderItem(seatId)` та унікального `Seat(eventId, rowLabel, number)`.
- ADR-003: [тип для грошей](../adr/0003-money-type.md).

## План без індексу (100 000 подій)

```
Limit  (actual time=20.466..20.692 rows=21 loops=1)
  ->  Gather Merge  (Workers Launched: 1)
        ->  Sort  (Sort Key: "startsAt", id; top-N heapsort)
              ->  Parallel Seq Scan on "Event"  (rows=50005 loops=2)
Execution Time: 20.755 ms
```

## План з індексом

```
Limit  (actual time=0.019..0.023 rows=21 loops=1)
  ->  Index Scan using "Event_startsAt_id_idx" on "Event"  (rows=21)
Execution Time: 0.056 ms
```

## N+1

| Варіант | Запитів на одну сторінку `/events` |
| --- | --- |
| майданчик довантажується в циклі | 22 (1 + 21) |
| `include` + `relationLoadStrategy: "join"` | 1 |

Без `previewFeatures = ["relationJoins"]` Prisma 6 виконує `include` окремим `SELECT`, і запитів було б 2.
