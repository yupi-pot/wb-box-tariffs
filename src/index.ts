import 'dotenv/config';
import cron from 'node-cron';
import { db } from './db/knex';
import { config } from './config';
import { fetchTariffsJob } from './jobs/fetchTariffs.job';
import { syncSheetsJob } from './jobs/syncSheets.job';

// ─── хелперы ─────────────────────────────────────────────────────────────────

// оборачиваю джоб в try/catch чтобы ошибка в одном запуске не убивала весь крон-шедулер
function safeRun(name: string, fn: () => Promise<void>) {
  return async () => {
    try {
      await fn();
    } catch (err) {
      console.error(`[${name}] упал с ошибкой:`, err instanceof Error ? err.message : err);
    }
  };
}

// ─── инит бд ─────────────────────────────────────────────────────────────────

// создаю таблицу если её ещё нет — проще чем возиться с knex migrations в продакшне
async function initDB(): Promise<void> {
  console.log('[db] проверяю таблицы...');

  const exists = await db.schema.hasTable('tariffs_box');

  if (!exists) {
    await db.schema.createTable('tariffs_box', (table) => {
      table.increments('id').primary();

      // дата снапшота YYYY-MM-DD
      table.date('date').notNullable();

      // название склада как в апи вб
      table.string('warehouse_name', 255).notNullable();

      // коэффициент по которому сортирую в гугл таблицах
      table.decimal('box_delivery_and_storage_expr', 10, 4).notNullable().defaultTo(0);
      table.decimal('box_delivery_base', 10, 4).notNullable().defaultTo(0);
      table.decimal('box_delivery_liter', 10, 4).notNullable().defaultTo(0);
      table.decimal('box_storage_base', 10, 4).notNullable().defaultTo(0);
      table.decimal('box_storage_liter', 10, 4).notNullable().defaultTo(0);

      // сырой json — на случай если апи поменяет структуру
      table.jsonb('raw_data').nullable();

      table.timestamp('updated_at').notNullable().defaultTo(db.fn.now());

      // уникальный индекс по (дата + склад) — основа для upsert
      table.unique(['date', 'warehouse_name'], {
        indexName: 'uq_tariffs_box_date_warehouse',
      });

      table.index('date', 'idx_tariffs_box_date');
    });

    console.log('[db] таблица tariffs_box создана');
  } else {
    console.log('[db] таблица tariffs_box уже существует, пропускаю');
  }
}

// ─── точка входа ─────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log('[app] стартую wb-tariffs-service');

  await initDB();

  // запускаю оба джоба сразу при старте, чтобы данные были с первой секунды
  await safeRun('fetchTariffs', fetchTariffsJob)();
  await safeRun('syncSheets', syncSheetsJob)();

  // вешаю крон по расписанию из конфига
  cron.schedule(config.cron.fetch, safeRun('fetchTariffs', fetchTariffsJob), {
    timezone: 'Europe/Moscow',
  });
  console.log(`[cron] fetchTariffs запланирован: "${config.cron.fetch}"`);

  cron.schedule(config.cron.sync, safeRun('syncSheets', syncSheetsJob), {
    timezone: 'Europe/Moscow',
  });
  console.log(`[cron] syncSheets запланирован:  "${config.cron.sync}"`);

  console.log('[app] работаю, жду крон-тиков...');
}

main().catch((err) => {
  console.error('[app] фатальная ошибка при старте:', err);
  process.exit(1);
});
