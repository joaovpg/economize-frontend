import { formatCurrency } from "../../../../lib/formatters";
import { describeAverageComparison, formatPercent } from "./summary-format";

import type { MonthModel } from "./summary-model";
import type { PaintedNode } from "./summary-view";

const PREVIOUS_MONTHS = 5;

/**
 * Ranking do nível atual, por valor, sem agrupar em "Outras". Cada linha é um botão: é o caminho
 * por teclado e a alternativa textual à rosca.
 */
export function SummaryRanking({
  items,
  model,
  onSelect,
  total,
}: {
  items: readonly PaintedNode[];
  model: MonthModel;
  onSelect: (node: PaintedNode) => void;
  total: number;
}) {
  const previous = model.window.slice(0, PREVIOUS_MONTHS);
  const ordered = [...items].toSorted((a, b) => b.value - a.value);

  if (ordered.length === 0) {
    return <p className="m-0 text-body text-muted">Nenhum valor neste nível do mês.</p>;
  }

  return (
    <ol className="m-0 grid list-none content-start gap-2 p-0">
      {ordered.map((node) => {
        const average =
          previous.reduce((sum, month) => sum + model.valueInMonth(node, month), 0) /
          PREVIOUS_MONTHS;
        const share = total > 0 ? (node.value / total) * 100 : 0;
        const comparison = describeAverageComparison(node.value, average);
        const action = node.isLeaf ? "Mostra os lançamentos." : "Abre o próximo nível.";

        return (
          <li key={node.id}>
            <button
              aria-label={`${node.name}: ${formatCurrency(node.value)}, ${formatPercent(share)} do total. ${comparison}. ${action}`}
              className="grid w-full min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 rounded-control border border-border bg-surface px-3 py-2 text-left transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-brand motion-reduce:transition-none max-md:min-h-touch"
              onClick={() => onSelect(node)}
              type="button"
            >
              <span
                aria-hidden="true"
                className="mt-1 size-3 rounded-full bg-(--cor)"
                style={{ "--cor": node.color }}
              />
              <span className="min-w-0">
                <span className="block truncate text-body-strong text-foreground">{node.name}</span>
                <span className="block text-caption text-muted">{comparison}</span>
              </span>
              <span className="flex flex-col items-end">
                <span className="text-body-strong text-foreground tabular-nums">
                  {formatCurrency(node.value)}
                </span>
                <span className="text-caption text-muted tabular-nums">{formatPercent(share)}</span>
              </span>
              <span className="col-span-full h-1 w-full overflow-hidden rounded-full bg-surface-muted">
                <span
                  aria-hidden="true"
                  className="block h-full w-(--pct) rounded-full bg-(--cor)"
                  style={{
                    "--cor": node.color,
                    "--pct": `${Math.min(100, share).toFixed(2)}%`,
                  }}
                />
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
