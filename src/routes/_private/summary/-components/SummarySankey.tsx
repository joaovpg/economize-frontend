import { useMemo } from "react";

import { defineChart, link, rect, text, type ChartCurve } from "@tanstack/charts";
import { sankeyDiagram } from "@tanstack/charts/network/sankey";
import { Chart } from "@tanstack/charts/react";
import { tooltip } from "@tanstack/charts/tooltip";

import { formatCurrency } from "../../../../lib/formatters";
import { cn } from "../../../../utils/tailwind";
import { formatPercent } from "./summary-format";

import type { GraphLink, GraphNode, SankeyGraph } from "./summary-graph";
import type { PaintedNode } from "./summary-view";

/** Abaixo desta largura, o gráfico usa rótulos mais curtos e uma coluna lateral mais estreita. */
export const NARROW_WIDTH = 560;
const LABEL_GAP = 30;

/**
 * Faixa em S: sai e chega na horizontal, então as pontas ficam rentes às barras. A marca de link
 * padrão faz curvas verticais, que ficam ruins com colunas em que o fluxo é horizontal.
 */
const horizontalRibbon: ChartCurve = {
  area: () => "",
  line: (points) => {
    const start = points[0];
    const end = points.at(-1);

    if (!start || !end) {
      return "";
    }

    const middle = (start[0] + end[0]) / 2;

    return `M${start[0]},${start[1]}C${middle},${start[1]} ${middle},${end[1]} ${end[0]},${end[1]}`;
  },
};

/**
 * Halo com a cor da superfície atrás dos rótulos. A marca de texto não tem contorno, então o
 * contorno vai por CSS nos `text` do SVG; assim o nome continua legível sobre as faixas em ambos os
 * temas.
 */
const labelHaloClassName = [
  "[&_text]:[paint-order:stroke]",
  "[&_text]:[stroke:var(--color-surface)]",
  "[&_text]:[stroke-linejoin:round]",
  "[&_text]:[stroke-width:3px]",
].join(" ");

type PositionedNode = {
  key: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  data: GraphNode;
};

/** Escolhe quais rótulos cabem: por coluna, de cima para baixo, sem colidir com o anterior. */
function visibleLabels(nodes: readonly PositionedNode[]) {
  const columns = new Map<number, PositionedNode[]>();

  for (const node of nodes) {
    const column = Math.round(node.x0);

    columns.set(column, [...(columns.get(column) ?? []), node]);
  }

  const visible = new Set<string>();

  for (const group of columns.values()) {
    let last = Number.NEGATIVE_INFINITY;

    for (const node of [...group].toSorted((a, b) => a.y0 - b.y0)) {
      const center = (node.y0 + node.y1) / 2;

      if (center - last >= LABEL_GAP) {
        visible.add(node.key);
        last = center;
      }
    }
  }

  return visible;
}

function shorten(value: string, maximum: number) {
  return value.length > maximum ? `${value.slice(0, maximum - 1).trimEnd()}…` : value;
}

export function SummarySankey({
  ariaLabel,
  graph,
  height,
  narrow,
  percentBase,
  onSelect,
}: {
  ariaLabel: string;
  graph: SankeyGraph;
  height: number;
  narrow: boolean;
  /** Base dos percentuais do tooltip e dos rótulos. */
  percentBase: number;
  onSelect: (node: PaintedNode) => void;
}) {
  const definition = useMemo(() => {
    const percent = (value: number) =>
      percentBase > 0 ? formatPercent((value / percentBase) * 100) : "—";
    const nameLimit = narrow ? 18 : 22;
    const nodes: GraphNode[] = graph.nodes;
    const links: GraphLink[] = graph.links;

    return defineChart({
      color: {
        domain: nodes.map((node) => node.key),
        range: nodes.map((node) => node.color),
      },
      guides: false,
      marks: [
        sankeyDiagram({
          align: (node, columns) => Math.min(node.data.column, columns - 1),
          inset: ({ width }) => ({
            bottom: 8,
            left: 4,
            right: width < NARROW_WIDTH ? 150 : 200,
            top: 8,
          }),
          iterations: 32,
          linkKey: (item: GraphLink) => item.key,
          links,
          linkSort: null,
          nodeKey: (node: GraphNode) => node.key,
          nodePadding: LABEL_GAP,
          nodes,
          nodeSort: null,
          nodeWidth: 12,
          source: (item: GraphLink) => item.source,
          target: (item: GraphLink) => item.target,
          value: (item: GraphLink) => item.value,
          marks: ({ links: positionedLinks, nodes: positionedNodes }) => {
            const labelled = visibleLabels(positionedNodes);
            const labelNodes = positionedNodes.filter((node) => labelled.has(node.key));

            return [
              link(positionedLinks, {
                curve: horizontalRibbon,
                key: "key",
                lineCap: "butt",
                stroke: (flow) => flow.data.color,
                strokeOpacity: 0.32,
                strokeWidth: (flow) => Math.max(1, flow.width),
                x1: "x1",
                x2: "x2",
                y1: "y1",
                y2: "y2",
              }),
              rect(positionedNodes, {
                color: "key",
                inset: 0,
                key: "key",
                x1: "x0",
                x2: "x1",
                y1: "y0",
                y2: "y1",
              }),
              text(labelNodes, {
                anchor: "start",
                dy: -3,
                fill: "var(--color-foreground)",
                fontSize: 12,
                fontWeight: 600,
                key: "key",
                text: (node) => shorten(node.data.name, nameLimit),
                x: (node) => node.x1 + 6,
                y: (node) => node.y,
              }),
              text(labelNodes, {
                anchor: "start",
                dy: 11,
                fill: "var(--color-muted)",
                fontSize: 11,
                key: "key",
                text: (node) => `${formatCurrency(node.data.value)} · ${percent(node.data.value)}`,
                x: (node) => node.x1 + 6,
                y: (node) => node.y,
              }),
            ] as const;
          },
        }),
      ],
      scales: {
        x: null,
        y: null,
      },
      tooltip: {
        content: (points) => {
          const point = points[0];

          if (!point) {
            return { rows: [] };
          }

          // O ponto traz a chave com o prefixo da marca; o nó e a ligação estão no próprio dado.
          const item = point.datum;

          if (item.kind === "node") {
            const node = item.data;
            const rows = [{ label: "Total", value: formatCurrency(node.value) }];

            if (node.breakdown) {
              rows.push(
                { label: "Realizado", value: formatCurrency(node.breakdown.realized) },
                { label: "Planejado", value: formatCurrency(node.breakdown.planned) },
              );
            }

            return {
              rows: [...rows, { label: "Do total", value: percent(node.value) }],
              title: node.name,
            };
          }

          return {
            rows: [
              { label: "Valor", value: formatCurrency(item.value) },
              { label: "Do total", value: percent(item.value) },
            ],
            title: `${item.sourceNode.data.name} → ${item.targetNode.data.name}`,
          };
        },
        use: tooltip,
      },
    });
  }, [graph, narrow, percentBase]);

  return (
    <Chart
      ariaLabel={ariaLabel}
      className={cn("text-caption text-muted", labelHaloClassName)}
      definition={definition}
      height={height}
      onSelect={(point) => {
        if (!point) {
          return;
        }

        // Clicar na faixa equivale a clicar no nó de destino.
        const item = point.datum;
        const target = item.kind === "node" ? item.data.target : item.targetNode.data.target;

        if (target) {
          onSelect(target);
        }
      }}
    />
  );
}
