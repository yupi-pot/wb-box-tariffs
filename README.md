# wb-tariffs-service

Сервис получает тарифы коробов Wildberries и синхронизирует их в Google Таблицы.

## Что реализовано

- Ежечасный запрос к WB API (`/api/v1/tariffs/box`) и сохранение данных в PostgreSQL
- Один ряд на склад в день — повторные запросы обновляют запись (UPSERT), не дублируют
- Ежечасная выгрузка актуальных тарифов в Google Таблицы (лист `stocks_coefs`), отсортированных по коэффициенту
- Поддержка любого количества Google Таблиц через `GOOGLE_SHEET_IDS`
- При старте оба задания выполняются сразу, не ожидая первого крон-тика

## Запуск

**1. Клонировать репозиторий**
```bash
git clone <repo-url>
cd wb-tariffs-service
```

**2. Заполнить конфиг**
```bash
cp .env.example .env
```
Открыть `.env` и указать:
- `WB_API_TOKEN` — токен Wildberries API
- `GOOGLE_SHEET_IDS` — ID Google Таблиц через запятую

**3. Добавить ключ Google Service Account**
```bash
cp credentials/google-service-account.json.example credentials/google-service-account.json
```
Вставить данные сервисного аккаунта в файл и выдать ему права редактора в каждой таблице из `GOOGLE_SHEET_IDS`.

**4. Запустить**
```bash
docker compose up
```

## Проверка

Логи приложения:
```bash
docker compose logs -f app
```

Данные в БД:
```bash
docker compose exec db psql -U postgres -c "SELECT date, warehouse_name, box_delivery_and_storage_expr FROM tariffs_box ORDER BY box_delivery_and_storage_expr ASC LIMIT 10;"
```
