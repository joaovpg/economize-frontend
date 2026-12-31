import { formatBalance, formatCurrency } from "../../../../lib/formatters";
import { formatPercent } from "./summary-format";

import type { MonthTotals } from "./summary-model";

/** Indicadores do mês. Verde e vermelho aparecem só nos totais; o resultado também diz por extenso. */
export function SummaryIndicators({ totals }: { totals: MonthTotals }) {
  const surplus = totals.result >= 0;
  const indicators = [
    {
      detail: "Receitas do mês",
      id: "entries",
      label: "Entradas",
      tone: "text-success",
      value: formatCurrency(totals.entries),
    },
    {
      detail: "Despesas do mês",
      id: "expenses",
      label: "Saídas",
      tone: "text-danger",
      value: formatCurrency(totals.expenses),
    },
    {
      detail: surplus ? "Sobra do mês" : "Coberto pelo saldo",
      id: "result",
      label: "Resultado",
      tone: surplus ? "text-success" : "text-danger",
      value: formatBalance(totals.result),
    },
    {
      detail:
        totals.resultPercent === null ? "Sem entradas no mês" : "Resultado dividido pelas entradas",
      id: "percent",
      label: "Resultado sobre entradas",
      tone: "text-foreground",
      value: totals.resultPercent === null ? "—" : formatPercent(totals.resultPercent),
    },
  ];

  return (
    <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {indicators.map((indicator) => (
        <div
          className="grid min-w-0 content-start gap-1 rounded-surface border border-border bg-surface p-4"
          key={indicator.id}
        >
          <dt className="text-caption text-muted">{indicator.label}</dt>
          <dd className={`m-0 text-metric ${indicator.tone}`}>{indicator.value}</dd>
          <dd className="m-0 text-caption text-muted">{indicator.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
