import { google } from 'googleapis';
import * as fs from 'fs';
import { config } from '../config';
import type { TariffBoxRow } from '../types';

// ─── авторизация ──────────────────────────────────────────────────────────────

function getAuth() {
  const keyFile = config.google.serviceAccountPath;

  // если json-ключ не положили — лучше сразу упасть с понятной ошибкой
  if (!fs.existsSync(keyFile)) {
    throw new Error(
      `не нашёл ключ сервисного аккаунта по пути: ${keyFile}\n` +
        'скопируй credentials/google-service-account.json.example → credentials/google-service-account.json и заполни'
    );
  }

  const auth = new google.auth.GoogleAuth({
    keyFile,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  return auth;
}

// ─── шапка таблицы ────────────────────────────────────────────────────────────

const HEADERS = [
  'Дата',
  'Склад',
  'Коэффициент (доставка + хранение)',
  'Доставка (база, руб.)',
  'Доставка (за литр, руб.)',
  'Хранение (база, руб.)',
  'Хранение (за литр, руб.)',
];

// ─── публичное апи ────────────────────────────────────────────────────────────

// пишу тарифы во все таблицы из конфига
// данные уже отсортированы по коэффициенту снаружи
// если какая-то таблица упала — логирую ошибку, но не останавливаю остальные
export async function syncToAllSheets(tariffs: TariffBoxRow[]): Promise<void> {
  const auth = getAuth();
  const sheets = google.sheets({ version: 'v4', auth });

  const values = buildValues(tariffs);
  console.log(`[sheets] подготовил ${values.length} строк (включая шапку), первая строка:`, values[0]);
  console.log(`[sheets] пример данных (строка 2):`, values[1]);

  const errors: string[] = [];

  for (const spreadsheetId of config.google.sheetIds) {
    try {
      await syncSheet(sheets, spreadsheetId, config.google.sheetName, values);
      console.log(`[sheets] синканул → ${spreadsheetId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`spreadsheetId=${spreadsheetId}: ${msg}`);
      console.error(`[sheets] ошибка → ${spreadsheetId}:`, msg);
    }
  }

  if (errors.length > 0) {
    throw new Error(`не смог синкнуть часть таблиц:\n${errors.join('\n')}`);
  }
}

// ─── хелперы ─────────────────────────────────────────────────────────────────

type SheetsClient = ReturnType<typeof google.sheets>;

async function syncSheet(
  sheets: SheetsClient,
  spreadsheetId: string,
  sheetName: string,
  values: (string | number)[][]
): Promise<void> {
  // проверяю что лист существует, если нет — создаю
  await ensureSheetExists(sheets, spreadsheetId, sheetName);

  const range = `${sheetName}!A1`;

  // чищу старые данные перед записью
  const clearRes = await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: `${sheetName}!A:Z`,
  });
  console.log(`[sheets] очистил диапазон, clearedRange:`, clearRes.data.clearedRange);

  // пишу шапку + строки с данными
  const updateRes = await sheets.spreadsheets.values.update({
    spreadsheetId,
    range,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values },
  });
  console.log(`[sheets] update ответ: updatedRows=${updateRes.data.updatedRows}, updatedCells=${updateRes.data.updatedCells}, updatedRange=${updateRes.data.updatedRange}`);
}

async function ensureSheetExists(
  sheets: SheetsClient,
  spreadsheetId: string,
  sheetName: string
): Promise<void> {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const exists = meta.data.sheets?.some(
    (s) => s.properties?.title === sheetName
  );

  // если листа stocks_coefs ещё нет — создаю его сам
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            addSheet: {
              properties: { title: sheetName },
            },
          },
        ],
      },
    });
    console.log(`[sheets] создал лист "${sheetName}" в таблице ${spreadsheetId}`);
  }
}

// превращаю строки из бд в двумерный массив для sheets api
// первым рядом всегда иду шапка
function buildValues(tariffs: TariffBoxRow[]): (string | number)[][] {
  const dataRows = tariffs.map((t) => [
    // pg возвращает date-колонку как Date-объект (несмотря на тип string), приводим через new Date
    new Date(t.date as unknown as string).toISOString().slice(0, 10),
    t.warehouse_name,
    // числа приходят как строки из pg decimal, конвертирую
    parseFloat(String(t.box_delivery_and_storage_expr)),
    parseFloat(String(t.box_delivery_base)),
    parseFloat(String(t.box_delivery_liter)),
    parseFloat(String(t.box_storage_base)),
    parseFloat(String(t.box_storage_liter)),
  ]);

  return [HEADERS, ...dataRows];
}
