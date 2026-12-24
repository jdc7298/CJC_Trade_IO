import Decimal from "decimal.js";

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

export { Decimal };

export function money(value: Decimal.Value): Decimal {
  return new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function qty(value: Decimal.Value): Decimal {
  return new Decimal(value);
}

export function px(value: Decimal.Value): Decimal {
  return new Decimal(value).toDecimalPlaces(6, Decimal.ROUND_HALF_UP);
}

export function str(value: Decimal.Value): string {
  return new Decimal(value).toFixed();
}
