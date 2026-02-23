import { db } from '../db/knex';
import type { TariffBoxRow, WbWarehouseTariff } from '../types';

const TABLE = 'tariffs_box';

// upsert тарифов за конкретную дату — если строка уже есть, обновляю её, не создаю дубль
// так за один день всегда один ряд на склад, каждый часовой запуск просто освежает данные
export async function upsertTariffs(
  date: string,
  tariffs: WbWarehouseTariff[]
): Promise<void> {
  if (tariffs.length === 0) return;

  const rows: TariffBoxRow[] = tariffs.map((t) => ({
    date,
    warehouse_name: t.warehouseName,
    // апи отдаёт строки, конвертирую в числа
    box_delivery_and_storage_expr: parseFloat(t.boxDeliveryAndStorageExpr) || 0,
    box_delivery_base: parseFloat(t.boxDeliveryBase) || 0,
    box_delivery_liter: parseFloat(t.boxDeliveryLiter) || 0,
    box_storage_base: parseFloat(t.boxStorageBase) || 0,
    box_storage_liter: parseFloat(t.boxStorageLiter) || 0,
    raw_data: t,
    updated_at: new Date(),
  }));

  // у knex нет встроенного upsert для pg, использую onConflict().merge()
  // конфликт будет по уникальному индексу (date, warehouse_name)
  await db.transaction(async (trx) => {
    for (const row of rows) {
      await trx(TABLE)
        .insert(row)
        .onConflict(['date', 'warehouse_name'])
        .merge([
          'box_delivery_and_storage_expr',
          'box_delivery_base',
          'box_delivery_liter',
          'box_storage_base',
          'box_storage_liter',
          'raw_data',
          'updated_at',
        ]);
    }
  });
}

// тащу сегодняшние тарифы из бд, уже отсортированные по коэффициенту по возрастанию
export async function getTodayTariffs(): Promise<TariffBoxRow[]> {
  const today = getTodayIso();

  return db<TariffBoxRow>(TABLE)
    .where({ date: today })
    .orderBy('box_delivery_and_storage_expr', 'asc');
}

// сегодня в формате YYYY-MM-DD
function getTodayIso(): string {
  const now = new Date();
  return now.toISOString().slice(0, 10);
}
