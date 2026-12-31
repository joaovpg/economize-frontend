import { formatCurrency } from "../../../../lib/formatters";
import { getMonthName } from "../../../../lib/transaction-month";
import { roundMoney } from "./summary-model";

/** Sinal de menos do projeto: o mesmo "−" (U+2212) em valores, percentuais e saldos. */
export const MINUS_SIGN = "−";

/** Percentual com uma casa decimal, vírgula e sinal "−" quando negativo. */
export function formatPercent(value: number) {
  const sign = value < 0 ? MINUS_SIGN : "";

  return `${sign}${Math.abs(value).toFixed(1).replace(".", ",")}%`;
}

/** Rótulo curto de um mês (yyyy-MM), por exemplo "dez/26". */
export function formatShortMonth(month: string) {
  const [year = "", monthNumber = "1"] = month.split("-");
  const name = getMonthName(Number(monthNumber)).slice(0, 3).toLowerCase();

  return `${name}/${year.slice(2)}`;
}

/** Texto da comparação com a média dos cinco meses anteriores. Diz o sinal por extenso. */
export function describeAverageComparison(value: number, average: number): string {
  if (average === 0) {
    return "Novo: sem valor nos 5 meses anteriores";
  }

  const difference = roundMoney(value - average);

  if (Math.abs(difference) < 0.005) {
    return "Na média dos últimos 5 meses";
  }

  const percent = Math.round((Math.abs(difference) / average) * 100);
  const absolute = formatCurrency(Math.abs(difference));

  return difference > 0
    ? `${absolute} acima da média dos últimos 5 meses (+${percent}%)`
    : `${absolute} abaixo da média dos últimos 5 meses (${MINUS_SIGN}${percent}%)`;
}
