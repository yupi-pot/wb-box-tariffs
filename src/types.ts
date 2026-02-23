// ─── типы для wb api ──────────────────────────────────────────────────────────

// один склад из ответа апишки вб — все поля приходят строками, конвертирую при сохранении
export interface WbWarehouseTariff {
  boxDeliveryAndStorageExpr: string;
  boxDeliveryBase: string;
  boxDeliveryLiter: string;
  boxStorageBase: string;
  boxStorageLiter: string;
  warehouseName: string;
}

// корневой ответ от GET /api/v1/tariffs/box
export interface WbTariffsBoxResponse {
  response: {
    data: {
      warehouseList: WbWarehouseTariff[];
      dtNextBox: string;
      dtTillMax: string;
    };
  };
}

// ─── типы для бд ──────────────────────────────────────────────────────────────

// строка в таблице tariffs_box, один склад за один день
export interface TariffBoxRow {
  id?: number;
  date: string;                         // формат YYYY-MM-DD
  warehouse_name: string;
  box_delivery_and_storage_expr: number;
  box_delivery_base: number;
  box_delivery_liter: number;
  box_storage_base: number;
  box_storage_liter: number;
  raw_data?: WbWarehouseTariff;         // сырой ответ апи, на всякий случай храню
  updated_at?: Date;
}

// ─── типы для гугл таблиц ─────────────────────────────────────────────────────

// одна строка которую пишу в stocks_coefs
export interface SheetRow {
  warehouseName: string;
  boxDeliveryAndStorageExpr: number;
  boxDeliveryBase: number;
  boxDeliveryLiter: number;
  boxStorageBase: number;
  boxStorageLiter: number;
  date: string;
}
