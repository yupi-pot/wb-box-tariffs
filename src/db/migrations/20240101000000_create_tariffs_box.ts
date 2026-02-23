import type { Knex } from 'knex';

const TABLE = 'tariffs_box';

// создаю таблицу для тарифов, один склад = одна строка за день
// unique по (date, warehouse_name) нужен чтобы делать upsert — не плодить дубли при каждом запуске крона
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable(TABLE, (table) => {
    table.increments('id').primary();

    // дата за которую снапшот, формат YYYY-MM-DD
    table.date('date').notNullable().comment('дата тарифного снапшота');

    // название склада как приходит из апи вб
    table.string('warehouse_name', 255).notNullable();

    // ── поля тарифов из апи ──────────────────────────────────────
    // основной коэффициент по которому сортирую в гугл таблицах
    table
      .decimal('box_delivery_and_storage_expr', 10, 4)
      .notNullable()
      .defaultTo(0)
      .comment('коэффициент доставка + хранение');

    table
      .decimal('box_delivery_base', 10, 4)
      .notNullable()
      .defaultTo(0)
      .comment('базовая стоимость доставки, руб');

    table
      .decimal('box_delivery_liter', 10, 4)
      .notNullable()
      .defaultTo(0)
      .comment('доставка за доп. литр, руб');

    table
      .decimal('box_storage_base', 10, 4)
      .notNullable()
      .defaultTo(0)
      .comment('базовая стоимость хранения, руб');

    table
      .decimal('box_storage_liter', 10, 4)
      .notNullable()
      .defaultTo(0)
      .comment('хранение за доп. литр, руб');

    // сырой json — пригодится при дебаге, если апи вдруг поменяет структуру
    table.jsonb('raw_data').nullable().comment('сырой объект из ответа апи');

    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());

    // один ряд на (дата + склад), при каждом часовом запуске просто обновляю его
    table.unique(['date', 'warehouse_name'], {
      indexName: 'uq_tariffs_box_date_warehouse',
    });

    table.index('date', 'idx_tariffs_box_date');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists(TABLE);
}
