import type { MonthModel, Palette, Side, SummaryNode } from "./summary-model";

/** Nó com a cor da tela atual. Cores dependem do nível exibido, por isso não ficam no modelo. */
export type PaintedNode = Omit<SummaryNode, "children" | "items"> & {
  color: string;
  children: readonly PaintedNode[];
  items: readonly PaintedNode[];
};

/** Percentuais de mistura da cor do primeiro nível com o fundo, para os níveis mais fundos. */
const TINTS = [84, 66, 50, 36, 24] as const;
const OTHERS_SHARE = 0.02;
const MIN_OTHERS = 2;
const COLOR_OTHERS_EXPENSE = "var(--color-category-other)";
const COLOR_OTHERS_INCOME = "color-mix(in oklab, var(--color-success) 50%, var(--color-surface))";
export const OVERVIEW_PARENT_ID = "raiz-saida";

export function neutralColor(side: Side) {
  return side === "entrada" ? COLOR_OTHERS_INCOME : COLOR_OTHERS_EXPENSE;
}

function tint(base: string, index: number) {
  return `color-mix(in oklab, ${base} ${TINTS[index % TINTS.length]}%, var(--color-surface))`;
}

/**
 * Pinta uma lista de irmãos. Sem `base`, cada irmão recebe a cor da paleta (nível principal); os
 * níveis abaixo são tons dessa cor, de modo que cada grupo se vê como uma família.
 */
export function paint(
  nodes: readonly SummaryNode[],
  palette: ReadonlyMap<string, string>,
  side: Side,
  base: string | null,
): PaintedNode[] {
  return nodes.map((node, index) => {
    const color = base === null ? (palette.get(node.id) ?? neutralColor(side)) : tint(base, index);

    return {
      ...node,
      children: paint(node.children, palette, side, base ?? color),
      color,
      items: [],
    };
  });
}

/** Posição na ordenação: categorias, depois "Sem categoria" e, por último, "Outras". */
function sortRank(node: PaintedNode) {
  if (node.kind === "outras") {
    return 2;
  }

  return node.kind === "sem-categoria" ? 1 : 0;
}

/** Ordena por nome; "Sem categoria" e "Outras" ficam no fim. */
export function sortByName(nodes: readonly PaintedNode[]): PaintedNode[] {
  return [...nodes].toSorted(
    (a, b) => sortRank(a) - sortRank(b) || a.name.localeCompare(b.name, "pt-BR"),
  );
}

/**
 * Agrupa em "Outras (n)" os nós menores que 2% da base, quando há pelo menos dois. O agrupamento
 * vale por nível: cada pai agrupa os próprios filhos.
 */
export function groupOthers(
  nodes: readonly PaintedNode[],
  base: number,
  parentId: string,
): PaintedNode[] {
  const small = nodes.filter((node) => base > 0 && node.value < base * OTHERS_SHARE);

  if (small.length < MIN_OTHERS) {
    return [...nodes];
  }

  const large = nodes.filter((node) => !small.includes(node));
  const first = small[0];
  const side = first?.side ?? "saida";
  const others: PaintedNode = {
    children: [],
    categoryId: null,
    color: neutralColor(side),
    id: `outras:${parentId}`,
    isLeaf: true,
    items: small,
    kind: "outras",
    members: small.flatMap((node) => node.members),
    name: `Outras (${small.length})`,
    planned: small.reduce((total, node) => total + node.planned, 0),
    realized: small.reduce((total, node) => total + node.realized, 0),
    side,
    value: small.reduce((total, node) => total + node.value, 0),
  };

  return [...large, others];
}

/** Lista de um nível da visão: o que a rosca e o ranking mostram. */
export type BreakdownLevel = {
  items: readonly PaintedNode[];
  parentId: string;
  total: number;
};

export type SummaryView = {
  /** Visão geral (raízes de cada lado) ou categoria aberta, já com a cor da tela. */
  overview: Record<Side, readonly PaintedNode[]>;
  opened: PaintedNode | null;
  /** Caminho da categoria aberta até a raiz, para a trilha. */
  trail: readonly SummaryNode[];
  /** A categoria da URL não tem movimentação neste mês (ou com os filtros atuais). */
  missingCategory: boolean;
  breakdown: BreakdownLevel;
};

export function buildSummaryView({
  categoryId,
  model,
  side,
}: {
  categoryId: string | undefined;
  model: MonthModel;
  side: Side;
}): SummaryView {
  const overview: Record<Side, readonly PaintedNode[]> = {
    entrada: paint(model.roots.entrada, model.palette.entrada, "entrada", null),
    saida: paint(model.roots.saida, model.palette.saida, "saida", null),
  };
  const raw = categoryId ? model.findNode(side, categoryId) : null;
  const opened = raw ? paintOpened(raw, model.palette) : null;
  const breakdown = breakdownLevel(opened, overview.saida);

  return {
    missingCategory: categoryId !== undefined && raw === null,
    opened,
    breakdown,
    overview,
    trail: categoryId && raw ? model.pathTo(side, categoryId) : [],
  };
}

function paintOpened(node: SummaryNode, palette: Palette): PaintedNode {
  return {
    ...node,
    children: paint(node.children, palette[node.side], node.side, null),
    color: palette[node.side].get(node.id) ?? neutralColor(node.side),
    items: [],
  };
}

function breakdownLevel(opened: PaintedNode | null, overviewExpenses: readonly PaintedNode[]) {
  if (opened) {
    return {
      items: opened.children,
      parentId: opened.id,
      total: opened.value,
    };
  }

  return {
    items: overviewExpenses,
    parentId: OVERVIEW_PARENT_ID,
    total: overviewExpenses.reduce((total, node) => total + node.value, 0),
  };
}
