import { useMemo } from "react";

import { defineChart, lineY } from "@tanstack/charts";
import { dot } from "@tanstack/charts/dot";
import { Chart } from "@tanstack/charts/react";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { tooltip } from "@tanstack/charts/tooltip";

import { formatCurrency } from "../../../../lib/formatters";
import { MeasuredArea } from "./MeasuredArea";
import { formatShortMonth } from "./summary-format";

import type { MonthModel } from "./summary-model";
import type { PaintedNode } from "./summary-view";

const compactFormatter = new Intl.NumberFormat("pt-BR", {
  currency: "BRL",
  maximumFractionDigits: 1,
  notation: "compact",
  style: "currency",
});

type Row = { period: string; series: string; value: number };

const COLOR_ENTRIES = "var(--color-success)";
const COLOR_EXPENSES = "var(--color-danger)";

/**
 * Seis meses terminando no mês. Sem categoria aberta: entradas e saídas. Com categoria aberta: o
 * valor dessa categoria em cada mês, na cor dela.
 */
export function SummaryEvolution({
  ariaLabel,
  model,
  opened,
}: {
  ariaLabel: string;
  model: MonthModel;
  opened: PaintedNode | null;
}) {
  const series = useMemo(() => {
    if (opened) {
      return [{ color: opened.color, name: opened.name }];
    }

    return [
      { color: COLOR_ENTRIES, name: "Entradas" },
      { color: COLOR_EXPENSES, name: "Saídas" },
    ];
  }, [opened]);

  const rows = useMemo<Row[]>(() => {
    if (opened) {
      return model.window.map((month) => ({
        period: formatShortMonth(month),
        series: opened.name,
        value: model.valueInMonth(opened, month),
      }));
    }

    return model.monthly.flatMap((month) => [
      { period: formatShortMonth(month.month), series: "Entradas", value: month.entries },
      { period: formatShortMonth(month.month), series: "Saídas", value: month.expenses },
    ]);
  }, [model, opened]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {series.length > 1 && (
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-caption text-muted">
          {series.map((item) => (
            <li className="flex items-center gap-2" key={item.name}>
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-(--cor)"
                style={{ "--cor": item.color }}
              />
              {item.name}
            </li>
          ))}
        </ul>
      )}
      <MeasuredArea minHeight={260}>
        {(size) => (
          <EvolutionChart
            ariaLabel={ariaLabel}
            colors={series.map((item) => item.color)}
            height={Math.max(260, size.height)}
            names={series.map((item) => item.name)}
            rows={rows}
          />
        )}
      </MeasuredArea>
    </div>
  );
}

function EvolutionChart({
  ariaLabel,
  colors,
  height,
  names,
  rows,
}: {
  ariaLabel: string;
  colors: readonly string[];
  height: number;
  names: readonly string[];
  rows: readonly Row[];
}) {
  const definition = useMemo(
    () =>
      defineChart({
        color: {
          domain: [...names],
          range: [...colors],
        },
        focus: "group-x",
        marks: [
          lineY(rows, {
            color: "series",
            strokeWidth: 2,
            x: "period",
            y: "value",
            z: "series",
          }),
          dot(rows, {
            color: "series",
            r: 4,
            x: "period",
            y: "value",
          }),
        ],
        scales: {
          x: {
            scale: () => scalePoint(),
          },
          y: {
            axis: { ticks: { format: (value: number) => compactFormatter.format(value) } },
            grid: true,
            nice: true,
            scale: scaleLinear,
          },
        },
        tooltip: {
          content: (points) => {
            const first = points[0]?.datum;

            if (!first) {
              return { rows: [] };
            }

            return {
              rows: points.map((point) => ({
                label: point.datum.series,
                value: formatCurrency(point.datum.value),
              })),
              title: first.period,
            };
          },
          use: tooltip,
        },
      }),
    [colors, names, rows],
  );

  return (
    <Chart
      ariaLabel={ariaLabel}
      className="text-caption text-muted"
      definition={definition}
      height={height}
    />
  );
}
