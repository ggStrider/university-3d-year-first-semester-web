# Індекс slots_starts: план запиту
PostgreSQL 16, 1020 слотів, тестове середовище.

    EXPLAIN ANALYZE SELECT * FROM slots WHERE starts_at > now() ORDER BY starts_at, id LIMIT 20;

| | Без індексу | З індексом |
|---|---|---|
| Доступ | Seq Scan + Sort | Index Scan + Incremental Sort |
| Оцінка вартості | 50.49 | 3.41 |
| Час виконання | 0.197 мс | 0.055 мс |
