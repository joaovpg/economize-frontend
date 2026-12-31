import { useMemo, useRef } from "react";

import { defineChart } from "@tanstack/charts";
import { pie, polar, radialArc } from "@tanstack/charts/polar";
import { Chart } from "@tanstack/charts/react";
import { tooltip } from "@tanstack/charts/tooltip";

import { formatCurrency } from "../../../../lib/formatters";
import { cn } from "../../../../utils/tailwind";
import { MeasuredArea } from "./MeasuredArea";
import { formatPercent } from "./summary-format";
import { groupOthers, sortByName, type PaintedNode } from "./summary-view";
import { useElementSize } from "./use-element-size";

const DIAMETER_MIN = 200;
const DIAMETER_MAX = 320;
/** Altura reservada ao anel quando o cartão tem espaço de sobra, antes de a legenda entrar. */
const DIAMETER_PREFERRED = 240;
const GAP = 16;

type Slice = {
  key: string;
  color: string;
  value: number;
  node: PaintedNode;
};

/** Diâmetro do anel: cresce até o máximo com a altura disponível, descontando a legenda. */
function diameterFor(size: { height: number; width: number }, legendHeight: number) {
  const available = size.height > 0 ? size.height - legendHeight - GAP : DIAMETER_PREFERRED;
  const fit = size.width > 0 ? Math.min(size.width, available) : DIAMETER_PREFERRED;

  return Math.round(Math.min(DIAMETER_MAX, Math.max(DIAMETER_MIN, fit)));
}

/**
 * Rosca de saídas do nível atual, com a legenda logo abaixo. O anel e a legenda formam um bloco
 * centralizado no cartão. Cada fatia e cada linha da legenda fazem a mesma ação: abrir o nó.
 */
export function SummaryDonut({
  ariaLabel,
  items,
  onSelect,
  parentId,
  total,
}: {
  ariaLabel: string;
  items: readonly PaintedNode[];
  onSelect: (node: PaintedNode) => void;
  parentId: string;
  total: number;
}) {
  const slices = useMemo<Slice[]>(
    () =>
      groupOthers(sortByName(items), total, parentId).map((node) => ({
        color: node.color,
        key: node.id,
        node,
        value: node.value,
      })),
    [items, parentId, total],
  );
  const legendRef = useRef<HTMLUListElement>(null);
  const legendHeight = useElementSize(legendRef).height;

  return (
    <MeasuredArea minHeight={DIAMETER_MIN + GAP + legendHeight}>
      {(size) => (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
          <DonutRing
            ariaLabel={ariaLabel}
            diameter={diameterFor(size, legendHeight)}
            onSelect={onSelect}
            slices={slices}
            total={total}
          />
          <ul className="m-0 grid w-full max-w-sm list-none gap-1 p-0" ref={legendRef}>
            {slices.map((slice) => (
              <li key={slice.key}>
                <LegendRow onSelect={() => onSelect(slice.node)} slice={slice} total={total} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </MeasuredArea>
  );
}

function DonutRing({
  ariaLabel,
  diameter,
  onSelect,
  slices,
  total,
}: {
  ariaLabel: string;
  diameter: number;
  onSelect: (node: PaintedNode) => void;
  slices: readonly Slice[];
  total: number;
}) {
  const definition = useMemo(() => {
    const angles = pie(slices, { value: "value" });

    return defineChart({
      guides: false,
      marks: [
        polar({
          inset: 6,
          marks: [
            radialArc(angles, {
              cornerRadius: 3,
              fill: (slice: Slice) => slice.color,
              innerRadius: ({ radius }) => radius * 0.62,
              key: "key",
              stroke: "var(--color-surface)",
              strokeWidth: 2,
            }),
          ],
          radiusRatio: 0.94,
          scales: {
            angle: null,
            radius: null,
          },
        }),
      ],
      scales: {
        x: null,
        y: null,
      },
      tooltip: {
        content: (points) => {
          const slice = points[0]?.datum;

          if (!slice) {
            return { rows: [] };
          }

          const node = slice.node;

          return {
            rows: [
              { label: "Total", value: formatCurrency(node.value) },
              { label: "Realizado", value: formatCurrency(node.realized) },
              { label: "Planejado", value: formatCurrency(node.planned) },
              {
                label: "Do total",
                value: formatPercent(total > 0 ? (node.value / total) * 100 : 0),
              },
            ],
            title: node.name,
          };
        },
        use: tooltip,
      },
    });
  }, [slices, total]);

  return (
    <div className="relative size-(--diameter) shrink-0" style={{ "--diameter": `${diameter}px` }}>
      <Chart
        ariaLabel={ariaLabel}
        className="text-caption text-muted"
        definition={definition}
        height={diameter}
        onSelect={(point) => {
          if (point) {
            onSelect(point.datum.node);
          }
        }}
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-caption text-muted">Total</span>
        <span className="text-body-strong text-foreground tabular-nums">
          {formatCurrency(total)}
        </span>
      </div>
    </div>
  );
}

function LegendRow({
  onSelect,
  slice,
  total,
}: {
  onSelect: () => void;
  slice: Slice;
  total: number;
}) {
  const share = total > 0 ? (slice.value / total) * 100 : 0;

  return (
    <button
      className={cn(
        "grid w-full min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-control px-2 py-1 text-left transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand motion-reduce:transition-none",
        "max-md:min-h-touch",
      )}
      onClick={onSelect}
      type="button"
    >
      <span
        aria-hidden="true"
        className="size-3 rounded-full bg-(--cor)"
        style={{ "--cor": slice.color }}
      />
      <span className="min-w-0 truncate text-body text-foreground">{slice.node.name}</span>
      <span className="text-right">
        <span className="block text-body-strong text-foreground tabular-nums">
          {formatCurrency(slice.value)}
        </span>
        <span className="block text-caption text-muted tabular-nums">{formatPercent(share)}</span>
      </span>
    </button>
  );
}
