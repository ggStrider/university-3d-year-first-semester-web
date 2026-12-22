# Резервна копія та відновлення
Копія: `docker compose exec -T db pg_dump -U app -Fc consultations > backup.dump`

Перевірка відновлення в окрему базу:

    docker compose exec -T db createdb -U app restore_test
    docker compose exec -T db pg_restore -U app -d restore_test < backup.dump
    docker compose exec -T db psql -U app -d restore_test -c "SELECT count(*) FROM slots"
