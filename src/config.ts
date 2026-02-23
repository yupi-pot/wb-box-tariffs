import 'dotenv/config';

// тут собираю весь конфиг из .env в одном месте, чтобы не дёргать process.env по всему коду
export const config = {
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'postgres',
  },

  wb: {
    apiToken: process.env.WB_API_TOKEN || '',
    tariffsUrl: 'https://common-api.wildberries.ru/api/v1/tariffs/box',
  },

  google: {
    serviceAccountPath:
      process.env.GOOGLE_SERVICE_ACCOUNT_PATH ||
      './credentials/google-service-account.json',
    // айдишники таблиц через запятую в .env, тут парсю в массив
    sheetIds: (process.env.GOOGLE_SHEET_IDS || '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
    // название листа фиксированное по условию задачи
    sheetName: 'stocks_coefs',
  },

  cron: {
    fetch: process.env.CRON_FETCH || '0 * * * *',
    sync: process.env.CRON_SYNC || '5 * * * *',
  },
} as const;
