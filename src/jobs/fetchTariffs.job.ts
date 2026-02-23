import { fetchWbTariffs, getTodayIso } from '../services/wb.service';
import { upsertTariffs } from '../services/tariff.service';

// джоб #1 — стучусь в апи вб, тащу тарифы и апсертю в постгрес
// запускается каждый час, если запись на сегодня уже есть — просто обновляю её
export async function fetchTariffsJob(): Promise<void> {
  const date = getTodayIso();
  console.log(`[fetchTariffs] стартую, дата=${date}`);

  const tariffs = await fetchWbTariffs(date);
  console.log(`[fetchTariffs] получил ${tariffs.length} складов из апи вб`);

  await upsertTariffs(date, tariffs);
  console.log(`[fetchTariffs] записал ${tariffs.length} строк за дату ${date}`);
}
