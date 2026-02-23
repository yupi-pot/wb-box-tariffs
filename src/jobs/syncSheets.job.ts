import { getTodayTariffs } from '../services/tariff.service';
import { syncToAllSheets } from '../services/sheets.service';
import { config } from '../config';

// джоб #2 — читаю сегодняшние тарифы из бд и заливаю во все гугл таблицы
// запускается на 5 минут позже fetchTariffsJob чтобы данные уже точно были свежими
export async function syncSheetsJob(): Promise<void> {
  console.log(`[syncSheets] стартую — таблиц в конфиге: ${config.google.sheetIds.length}`);

  // если не настроили айдишники таблиц — нечего делать, предупреждаю и выхожу
  if (config.google.sheetIds.length === 0) {
    console.warn('[syncSheets] GOOGLE_SHEET_IDS пустой — синкать некуда');
    return;
  }

  const tariffs = await getTodayTariffs();
  console.log(`[syncSheets] достал из бд ${tariffs.length} строк`);

  // данных нет — скорее всего fetchTariffsJob ещё не отработал, пропускаю
  if (tariffs.length === 0) {
    console.warn('[syncSheets] данных за сегодня в бд нет — пропускаю');
    return;
  }

  await syncToAllSheets(tariffs);
  console.log('[syncSheets] готово');
}
