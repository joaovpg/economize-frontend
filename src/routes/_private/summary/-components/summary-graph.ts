import { groupOthers, sortByName, type PaintedNode } from "./summary-view";

import type { MonthTotals, Side } from "./summary-model";

/**
 * Desktop: origem → centro → saídas → subcategorias (ou, aberta uma categoria, origem → filhos →
 * netos). Mobile: "saidas" mostra centro → saídas e sobra; "entradas" mostra fontes → centro.
 */
export type SankeyLayout = "desktop" | "mobile-expenses" | "mobile-income";

export type GraphNode = {
  key: string;
  name: string;
  value: number;
  /** Realizado e planejado do nó, para o tooltip; ausentes nos nós fixos. */
  breakdown: { planned: number; realized: number } | null;
  color: string;
  column: number;
  /** Nó que abre ao clicar; nulo nos nós fixos (centro, sobra e coberto). */
  target: PaintedNode | null;
};

export type GraphLink = {
  key: string;
  source: string;
  target: string;
  value: number;
  color: string;
};

export type SankeyGraph = {
  nodes: GraphNode[];
  links: GraphLink[];
  tallestColumn: number;
};

const COLOR_INCOME = "var(--color-success)";
const COLOR_COVERED = "var(--color-warning)";
const COLOR_TOTAL = "var(--color-muted)";

function fromPainted(node: PaintedNode, key: string, column: number): GraphNode {
  return {
    breakdown: { planned: node.planned, realized: node.realized },
    color: node.color,
    column,
    key,
    name: node.name,
    target: node,
    value: node.value,
  };
}

function fixed(key: string, name: string, value: number, color: string, column: number): GraphNode {
  return { breakdown: null, color, column, key, name, target: null, value };
}

type Pair = { source: GraphNode; target: GraphNode; value: number };

function toGraph(nodes: GraphNode[], pairs: readonly Pair[]): SankeyGraph {
  const links: GraphLink[] = pairs
    .filter((pair) => pair.value > 0)
    .map((pair) => ({
      color: pair.target.key === "centro" ? pair.source.color : pair.target.color,
      key: `${pair.source.key}>${pair.target.key}`,
      source: pair.source.key,
      target: pair.target.key,
      value: pair.value,
    }));
  const perColumn = new Map<number, number>();

  for (const node of nodes) {
    perColumn.set(node.column, (perColumn.get(node.column) ?? 0) + 1);
  }

  return {
    links,
    nodes,
    tallestColumn: Math.max(0, ...perColumn.values()),
  };
}

/** Desktop e mobile na visão geral: centro com entradas à esquerda e saídas à direita. */
function buildOverviewGraph(
  totals: MonthTotals,
  overview: Record<Side, readonly PaintedNode[]>,
  layout: SankeyLayout,
): SankeyGraph {
  const centreValue = Math.max(totals.entries, totals.expenses);
  const entriesDominate = totals.entries >= totals.expenses;
  const showIncome = layout !== "mobile-expenses";
  const showExpenses = layout !== "mobile-income";
  const incomeColumn = 0;
  const centreColumn = layout === "mobile-expenses" ? 0 : 1;
  const expenseColumn = layout === "desktop" ? 2 : 1;
  const centre = fixed(
    "centro",
    entriesDominate ? "Entradas" : "Total do mês",
    centreValue,
    entriesDominate ? COLOR_INCOME : COLOR_TOTAL,
    centreColumn,
  );
  const nodes: GraphNode[] = [centre];
  const pairs: Pair[] = [];

  if (showIncome) {
    const sources = groupOthers(sortByName(overview.entrada), centreValue, "raiz-entrada").map(
      (node) => fromPainted(node, `entrada:${node.id}`, incomeColumn),
    );
    nodes.push(...sources);
    pairs.push(...sources.map((source) => ({ source, target: centre, value: source.value })));

    // "Coberto pelo saldo" só existe quando as saídas superam as entradas.
    const covered = Math.max(0, totals.expenses - totals.entries);

    if (covered > 0) {
      const coveredNode = fixed(
        "coberto",
        "Coberto pelo saldo",
        covered,
        COLOR_COVERED,
        incomeColumn,
      );

      nodes.push(coveredNode);
      pairs.push({ source: coveredNode, target: centre, value: covered });
    }
  }

  if (showExpenses) {
    const roots = groupOthers(sortByName(overview.saida), centreValue, "raiz-saida").map((node) =>
      fromPainted(node, `saida:${node.id}`, expenseColumn),
    );

    nodes.push(...roots);
    pairs.push(...roots.map((root) => ({ source: centre, target: root, value: root.value })));

    const surplus = Math.max(0, totals.entries - totals.expenses);

    if (surplus > 0) {
      const surplusNode = fixed("sobra", "Sobra do mês", surplus, COLOR_INCOME, expenseColumn);

      nodes.push(surplusNode);
      pairs.push({ source: centre, target: surplusNode, value: surplus });
    }

    if (layout === "desktop") {
      for (const root of roots) {
        const children = groupOthers(
          sortByName(root.target?.children ?? []),
          centreValue,
          root.key,
        ).map((child) => fromPainted(child, `saida:${child.id}`, 3));

        nodes.push(...children);
        pairs.push(
          ...children.map((child) => ({ source: root, target: child, value: child.value })),
        );
      }
    }
  }

  return toGraph(nodes, pairs);
}

/** Categoria aberta: origem à esquerda, filhos no meio e, no desktop, netos à direita. */
function buildOpenedGraph(opened: PaintedNode, layout: SankeyLayout): SankeyGraph {
  const origin = fixed(`origem:${opened.id}`, opened.name, opened.value, opened.color, 0);
  const children = groupOthers(sortByName(opened.children), opened.value, opened.id).map((child) =>
    fromPainted(child, `${opened.side}:${child.id}`, 1),
  );
  const nodes: GraphNode[] = [origin, ...children];
  const pairs: Pair[] = children.map((child) => ({
    source: origin,
    target: child,
    value: child.value,
  }));

  if (layout === "desktop") {
    for (const child of children) {
      const target = child.target;

      if (!target || target.isLeaf || target.kind === "outras") {
        continue;
      }

      const grandchildren = groupOthers(sortByName(target.children), opened.value, target.id).map(
        (grandchild) => fromPainted(grandchild, `${opened.side}:${grandchild.id}`, 2),
      );

      nodes.push(...grandchildren);
      pairs.push(
        ...grandchildren.map((grandchild) => ({
          source: child,
          target: grandchild,
          value: grandchild.value,
        })),
      );
    }
  }

  return toGraph(nodes, pairs);
}

export function buildSankeyGraph({
  layout,
  opened,
  overview,
  totals,
}: {
  layout: SankeyLayout;
  opened: PaintedNode | null;
  overview: Record<Side, readonly PaintedNode[]>;
  totals: MonthTotals;
}): SankeyGraph {
  return opened ? buildOpenedGraph(opened, layout) : buildOverviewGraph(totals, overview, layout);
}
