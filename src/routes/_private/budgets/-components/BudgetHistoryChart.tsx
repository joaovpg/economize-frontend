import { useMemo } from "react";

import { barY, defineChart, ruleY, stack } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";

import { formatCurrency } from "../../../../lib/formatters";
import { formatPeriod } from "./budget-format";

import type { PeriodoOrcamentoResponse } from "../../../../services/budgets/contracts";

type Serie = "Realizado" | "Planejado";

type HistoryRow = {
  period: PeriodoOrcamentoResponse;
  periodo: string;
  serie: Serie;
  valor: number;
};

const series: readonly Serie[] = ["Realizado", "Planejado"];

const compactCurrency = new Intl.NumberFormat("pt-BR", {
  currency: "BRL",
  maximumFractionDigits: 1,
  notation: "compact",
  style: "currency",
});

// Cores vêm dos tokens do tema (`--color-*`), que seguem o tema claro e escuro.
function fillFor(row: HistoryRow) {
  const tone = row.period.excedido ? "danger" : "brand";

  return row.serie === "Realizado" ? `var(--color-${tone})` : `var(--color-${tone}-soft)`;
}

function strokeFor(row: HistoryRow) {
  return row.period.excedido ? "var(--color-danger)" : "var(--color-brand)";
}

export function BudgetHistoryChart({
  periods,
  valorLimite,
}: {
  periods: PeriodoOrcamentoResponse[];
  valorLimite: number;
}) {
  const definition = useMemo(() => {
    const rows: HistoryRow[] = periods.flatMap((period) => {
      const periodo = formatPeriod(period);

      return [
        { period, periodo, serie: "Realizado", valor: period.realizado },
        { period, periodo, serie: "Planejado", valor: period.planejado },
      ];
    });

    return defineChart({
      color: {
        domain: series,
        range: ["var(--color-brand)", "var(--color-brand-soft)"],
      },
      focus: "group-x",
      marks: [
        barY(rows, {
          color: "serie",
          fill: fillFor,
          key: (row) => `${row.periodo}-${row.serie}`,
          layout: stack({ order: series }),
          maxThickness: 48,
          stroke: strokeFor,
          strokeWidth: 1,
          x: "periodo",
          y: "valor",
          z: "serie",
        }),
        ruleY([valorLimite], {
          stroke: "var(--color-foreground)",
          strokeDasharray: "4 3",
          strokeOpacity: 1,
          strokeWidth: 1.5,
        }),
      ],
      scales: {
        x: {
          scale: () => scaleBand().padding(0.24),
        },
        y: {
          axis: { ticks: { format: (value: number) => compactCurrency.format(value) } },
          grid: true,
          nice: true,
          scale: scaleLinear,
        },
      },
      tooltip: {
        content: (points) => {
          const period = points[0]?.datum.period;

          if (!period) {
            return { rows: [] };
          }

          return {
            rows: [
              { label: "Realizado", value: formatCurrency(period.realizado) },
              { label: "Planejado", value: formatCurrency(period.planejado) },
              { label: "Consumido", value: formatCurrency(period.consumido) },
              {
                label: period.excedido ? "Acima do limite" : "Disponível",
                value: formatCurrency(Math.abs(period.disponivel)),
              },
            ],
            title: formatPeriod(period),
          };
        },
        use: tooltip,
      },
    });
  }, [periods, valorLimite]);

  return (
    <Chart
      ariaLabel={`Consumo por período comparado ao limite de ${formatCurrency(valorLimite)}`}
      className="text-caption text-muted"
      definition={definition}
      height={240}
    />
  );
}
