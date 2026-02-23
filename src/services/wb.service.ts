import axios from 'axios';
import { config } from '../config';
import type { WbTariffsBoxResponse, WbWarehouseTariff } from '../types';

// стучусь в апи вб и тащу тарифы коробов за нужную дату
// если дату не передали — беру сегодня
export async function fetchWbTariffs(date?: string): Promise<WbWarehouseTariff[]> {
  const targetDate = date ?? getTodayIso();

  const response = await axios.get<WbTariffsBoxResponse>(config.wb.tariffsUrl, {
    params: { date: targetDate },
    headers: {
      Authorization: config.wb.apiToken,
    },
    timeout: 15_000,
  });

  const warehouseList = response.data?.response?.data?.warehouseList;

  // если апи вернула что-то непонятное — падаю с ошибкой, не хочу молча съедать мусор
  if (!Array.isArray(warehouseList)) {
    throw new Error(
      `неожиданная структура ответа от wb api: ${JSON.stringify(response.data)}`
    );
  }

  return warehouseList;
}

// отдаю сегодняшнюю дату в формате YYYY-MM-DD по локальному времени
export function getTodayIso(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
