import { Temporal } from "@js-temporal/polyfill";

import { parseTransactionMonth, type TransactionMonth } from "../../../../lib/transaction-month";

import type { PeriodoOrcamentoResponse } from "../../../../services/budgets/contracts";

const shortMonthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

function formatShortMonth(yearMonth: string) {
  const value = parseTransactionMonth(yearMonth);
  const date = new Date(Date.UTC(value.year, value.month - 1, 1));

  return shortMonthFormatter.format(date).replace(".", "");
}

/** Mês abreviado com ano, como "jan/2026", a partir de um valor yyyy-MM. */
export function formatMonth(yearMonth: string) {
  return `${formatShortMonth(yearMonth)}/${parseTransactionMonth(yearMonth).year}`;
}

/** Intervalo de meses de um período: "jan/2026" para um mês e "jan–mar/2026" no mesmo ano. */
export function formatPeriod(period: Pick<PeriodoOrcamentoResponse, "mesFinal" | "mesInicial">) {
  const { mesFinal, mesInicial } = period;

  if (mesInicial === mesFinal) {
    return formatMonth(mesInicial);
  }

  if (parseTransactionMonth(mesInicial).year === parseTransactionMonth(mesFinal).year) {
    return `${formatShortMonth(mesInicial)}–${formatMonth(mesFinal)}`;
  }

  return `${formatMonth(mesInicial)}–${formatMonth(mesFinal)}`;
}

export const periodicityOptions = [
  { label: "Mensal", value: 1 },
  { label: "Bimestral", value: 2 },
  { label: "Trimestral", value: 3 },
  { label: "Semestral", value: 6 },
  { label: "Anual", value: 12 },
] as const;

export function formatPeriodicity(mesesPorPeriodo: number) {
  return (
    periodicityOptions.find((option) => option.value === mesesPorPeriodo)?.label ??
    `A cada ${mesesPorPeriodo} meses`
  );
}

export const historySizeOptions = [3, 6, 12] as const;

export type HistorySize = (typeof historySizeOptions)[number];

/** Orçamento começou quando o mês inicial não é posterior ao mês selecionado na tela. */
export function hasBudgetStarted(mesInicial: string, selectedMonth: TransactionMonth) {
  return Temporal.PlainYearMonth.compare(parseTransactionMonth(mesInicial), selectedMonth) <= 0;
}

export type StackedBarSegments = {
  consumedPct: number;
  limitPct: number;
  planejadoPct: number;
  realizadoPct: number;
};

/**
 * Larguras da barra empilhada em porcentagem. A escala cresce além do limite quando o período é
 * excedido, e o marcador de limite mostra onde ele fica.
 */
export function getStackedBarSegments(
  period: Pick<PeriodoOrcamentoResponse, "consumido" | "planejado" | "realizado" | "valorLimite">,
): StackedBarSegments {
  const scale = Math.max(period.valorLimite, period.consumido);

  return {
    consumedPct: Math.round((period.consumido / period.valorLimite) * 100),
    limitPct: (period.valorLimite / scale) * 100,
    planejadoPct: (Math.min(period.planejado, scale - period.realizado) / scale) * 100,
    realizadoPct: (Math.min(period.realizado, scale) / scale) * 100,
  };
}
