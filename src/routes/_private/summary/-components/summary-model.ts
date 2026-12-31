import { buildCategoryTree, type CategoryTreeNode } from "../../../../lib/category-tree";

import type { CategoriaResponse } from "../../../../services/categories/contracts";
import type { ConsultaTransacaoItem } from "../../../../services/transactions/contracts";

export type Side = "entrada" | "saida";
export type NodeKind = "categoria" | "direto" | "sem-categoria" | "outras";

/**
 * Nó de uma das árvores do mês: categoria, "Direto em", "Sem categoria" ou "Outras". A cor não fica
 * aqui, porque depende de quais níveis estão na tela (ver `summary-view.ts`).
 */
export type SummaryNode = {
  /** Chave estável: o id da categoria; "Direto em" usa um sufixo próprio. */
  id: string;
  kind: NodeKind;
  name: string;
  side: Side;
  /** Categoria real vinculada ao nó; nulo em "Sem categoria" e "Outras". */
  categoryId: string | null;
  value: number;
  realized: number;
  planned: number;
  /** Filhos, incluindo "Direto em" quando a categoria tem valor próprio junto de filhos. */
  children: readonly SummaryNode[];
  /** Sem filhos: abrir o nó mostra os lançamentos, e não um nível mais fundo. */
  isLeaf: boolean;
  /** Ids de categoria cujos lançamentos compõem o nó, incluindo descendentes. */
  members: readonly string[];
  /** Nós agrupados, só em "Outras". */
  items: readonly SummaryNode[];
};

export type LedgerEntry = {
  key: string;
  accountId: string;
  categoryId: string | null;
  date: string;
  /** Mês financeiro (yyyy-MM). */
  month: string;
  description: string;
  side: Side;
  /** Valor absoluto, em centavos. */
  value: number;
  realized: boolean;
};

export type MonthTotals = {
  entries: number;
  expenses: number;
  result: number;
  /** Resultado sobre entradas em percentual; nulo quando não há entrada. */
  resultPercent: number | null;
};

export type MonthlyTotals = { month: string; entries: number; expenses: number };

export type Palette = Record<Side, ReadonlyMap<string, string>>;

export type MonthModel = {
  month: string;
  /** Seis meses terminando no mês selecionado, do mais antigo ao mais recente. */
  window: readonly string[];
  empty: boolean;
  totals: MonthTotals;
  monthly: readonly MonthlyTotals[];
  /** Raízes de cada lado depois da regra de raiz única: o primeiro nível da visão geral. */
  roots: Record<Side, readonly SummaryNode[]>;
  /** Árvores completas do mês, sem a regra de raiz única: base para localizar categorias. */
  rawRoots: Record<Side, readonly SummaryNode[]>;
  palette: Palette;
  valueInMonth: (node: SummaryNode, month: string) => number;
  entriesOf: (node: SummaryNode, month: string) => readonly LedgerEntry[];
  findNode: (side: Side, categoryId: string) => SummaryNode | null;
  /** Caminho da raiz até a categoria, na árvore completa. */
  pathTo: (side: Side, categoryId: string) => readonly SummaryNode[];
};

export const UNCATEGORIZED_ID = "sem-categoria";
const DIRECT_SUFFIX = "::direto";
/** Só estas origens são receitas e despesas: saldo inicial e transferências ficam de fora. */
const COUNTED_ORIGINS = new Set<ConsultaTransacaoItem["origem"]>([
  "TRANSACAO_SIMPLES",
  "TRANSACAO_RECORRENTE",
  "PARCELA",
]);
const EMPTY_TOTALS = { planned: 0, realized: 0, value: 0 };

type Totals = typeof EMPTY_TOTALS;

export function roundMoney(value: number) {
  return Math.round(value * 100) / 100 || 0;
}

/** Seis meses terminando em `month` (yyyy-MM), do mais antigo ao mais recente. */
export function monthWindow(month: string, size = 6): string[] {
  const [year = 0, monthNumber = 1] = month.split("-").map(Number);
  const base = year * 12 + (monthNumber - 1);

  return Array.from({ length: size }, (_, index) => {
    const total = base - (size - 1 - index);
    const yearOfTotal = Math.floor(total / 12);
    const monthOfTotal = (total % 12) + 1;

    return `${yearOfTotal.toString().padStart(4, "0")}-${monthOfTotal.toString().padStart(2, "0")}`;
  });
}

function addTotals(totals: Totals | undefined, entry: LedgerEntry): Totals {
  const current = totals ?? EMPTY_TOTALS;

  return {
    planned: roundMoney(current.planned + (entry.realized ? 0 : entry.value)),
    realized: roundMoney(current.realized + (entry.realized ? entry.value : 0)),
    value: roundMoney(current.value + entry.value),
  };
}

function sumBy<T>(items: readonly T[], value: (item: T) => number) {
  return roundMoney(items.reduce((total, item) => total + value(item), 0));
}

function toLedgerEntries({
  accountIds,
  categoryIds,
  items,
  months,
  onlyRealized,
}: {
  accountIds: readonly string[];
  categoryIds: ReadonlySet<string>;
  items: readonly ConsultaTransacaoItem[];
  months: ReadonlySet<string>;
  onlyRealized: boolean;
}): LedgerEntry[] {
  return items.flatMap((item): LedgerEntry[] => {
    const realized = item.situacao === "EFETIVADA";
    const month = item.dataFinanceira.slice(0, 7);
    const counted =
      COUNTED_ORIGINS.has(item.origem) &&
      item.valor !== 0 &&
      (accountIds.length === 0 || accountIds.includes(item.contaId)) &&
      (!onlyRealized || realized) &&
      months.has(month);

    if (!counted) {
      return [];
    }

    return [
      {
        accountId: item.contaId,
        categoryId: item.categoriaId && categoryIds.has(item.categoriaId) ? item.categoriaId : null,
        date: item.dataFinanceira,
        description: item.descricao,
        key: item.chaveItem,
        month,
        realized,
        side: item.valor > 0 ? "entrada" : "saida",
        value: roundMoney(Math.abs(item.valor)),
      },
    ];
  });
}

function buildCategoryNode(
  category: CategoryTreeNode<CategoriaResponse>,
  side: Side,
  direct: ReadonlyMap<string, Totals>,
): SummaryNode | null {
  const own = direct.get(category.id) ?? EMPTY_TOTALS;
  const childNodes = category.children
    .map((child) => buildCategoryNode(child, side, direct))
    .filter((node): node is SummaryNode => node !== null);

  if (childNodes.length === 0) {
    if (own.value === 0) {
      return null;
    }

    return {
      children: [],
      categoryId: category.id,
      id: category.id,
      isLeaf: true,
      items: [],
      kind: "categoria",
      members: [category.id],
      name: category.nome,
      planned: own.planned,
      realized: own.realized,
      side,
      value: own.value,
    };
  }

  const directNode: SummaryNode | null =
    own.value > 0
      ? {
          children: [],
          categoryId: category.id,
          id: `${category.id}${DIRECT_SUFFIX}`,
          isLeaf: true,
          items: [],
          kind: "direto",
          members: [category.id],
          name: `Direto em ${category.nome}`,
          planned: own.planned,
          realized: own.realized,
          side,
          value: own.value,
        }
      : null;
  const children = directNode ? [...childNodes, directNode] : childNodes;

  return {
    children,
    categoryId: category.id,
    id: category.id,
    isLeaf: false,
    items: [],
    kind: "categoria",
    members: [category.id, ...childNodes.flatMap((child) => child.members)],
    name: category.nome,
    planned: sumBy(children, (child) => child.planned),
    realized: sumBy(children, (child) => child.realized),
    side,
    value: sumBy(children, (child) => child.value),
  };
}

function buildSideRoots(
  tree: readonly CategoryTreeNode<CategoriaResponse>[],
  entries: readonly LedgerEntry[],
  side: Side,
): SummaryNode[] {
  const direct = new Map<string, Totals>();
  let uncategorized: Totals | undefined;

  for (const entry of entries) {
    if (entry.side !== side) {
      continue;
    }

    if (entry.categoryId === null) {
      uncategorized = addTotals(uncategorized, entry);
      continue;
    }

    direct.set(entry.categoryId, addTotals(direct.get(entry.categoryId), entry));
  }

  const roots = tree
    .map((category) => buildCategoryNode(category, side, direct))
    .filter((node): node is SummaryNode => node !== null);

  if (uncategorized && uncategorized.value > 0) {
    roots.push({
      children: [],
      categoryId: null,
      id: UNCATEGORIZED_ID,
      isLeaf: true,
      items: [],
      kind: "sem-categoria",
      members: [],
      name: "Sem categoria",
      planned: uncategorized.planned,
      realized: uncategorized.realized,
      side,
      value: uncategorized.value,
    });
  }

  return roots;
}

/** Com uma raiz só no lado, a raiz some e os filhos viram o primeiro nível. */
function applySingleRoot(roots: readonly SummaryNode[]): readonly SummaryNode[] {
  const [only] = roots;

  if (roots.length === 1 && only && only.kind === "categoria" && !only.isLeaf) {
    return only.children;
  }

  return roots;
}

/**
 * Entradas: a raiz que só tem receitas some, mesmo que haja receita lançada em categoria de gasto.
 * Sem isso, um reembolso em "Lazer" bastaria para a raiz das receitas voltar ao gráfico.
 */
function applyIncomeRoots(
  incomeRoots: readonly SummaryNode[],
  expenseRoots: readonly SummaryNode[],
): readonly SummaryNode[] {
  const expenseIds = new Set(expenseRoots.map((root) => root.id));
  const exclusive = incomeRoots.filter((root) => !expenseIds.has(root.id));

  if (exclusive.length !== 1) {
    return applySingleRoot(incomeRoots);
  }

  return incomeRoots.flatMap((root) =>
    exclusive.includes(root) ? applySingleRoot([root]) : [root],
  );
}

/**
 * Cores de categoria: cada irmão recebe uma posição pela ordem de nome na árvore completa (e não
 * pelo valor), então a cor de uma categoria não muda de um mês para outro. Saídas usam a paleta
 * categórica; entradas usam tons de verde, porque verde é só receita.
 */
function buildPaletteSide(
  tree: readonly CategoryTreeNode<CategoriaResponse>[],
  side: Side,
): Map<string, string> {
  const colors = new Map<string, string>();
  const assign = (siblings: readonly { id: string }[], extraKey: string | null) => {
    siblings.forEach((sibling, index) => {
      colors.set(sibling.id, colorAt(side, index));
    });

    if (extraKey !== null) {
      colors.set(extraKey, colorAt(side, siblings.length));
    }
  };

  const visit = (node: CategoryTreeNode<CategoriaResponse>) => {
    assign(node.children, `${node.id}${DIRECT_SUFFIX}`);
    node.children.forEach(visit);
  };

  assign(tree, null);
  tree.forEach(visit);

  return colors;
}

/** Paleta de cada lado, com a posição do irmão. Tons de verde para receita e categorias para gasto. */
export const EXPENSE_CATEGORY_COUNT = 8;
export const INCOME_SHADES = [100, 84, 70, 58, 48] as const;

function colorAt(side: Side, index: number) {
  if (side === "entrada") {
    const shade = INCOME_SHADES[index % INCOME_SHADES.length] ?? 100;

    return shade === 100
      ? "var(--color-success)"
      : `color-mix(in oklab, var(--color-success) ${shade}%, var(--color-surface))`;
  }

  return `var(--color-category-${(index % EXPENSE_CATEGORY_COUNT) + 1})`;
}

function buildPalette(tree: readonly CategoryTreeNode<CategoriaResponse>[]): Palette {
  return {
    entrada: buildPaletteSide(tree, "entrada"),
    saida: buildPaletteSide(tree, "saida"),
  };
}

function findIn(nodes: readonly SummaryNode[], categoryId: string): SummaryNode | null {
  for (const node of nodes) {
    if (node.id === categoryId) {
      return node;
    }

    const found = findIn(node.children, categoryId);

    if (found) {
      return found;
    }
  }

  return null;
}

function pathIn(
  nodes: readonly SummaryNode[],
  categoryId: string,
  ancestors: readonly SummaryNode[] = [],
): readonly SummaryNode[] | null {
  for (const node of nodes) {
    const path = [...ancestors, node];

    if (node.id === categoryId) {
      return path;
    }

    const found = pathIn(node.children, categoryId, path);

    if (found) {
      return found;
    }
  }

  return null;
}

/** Pertence ao nó: "Sem categoria", "Outras" (qualquer item agrupado) ou categoria e descendentes. */
function belongs(entry: LedgerEntry, node: SummaryNode): boolean {
  if (node.kind === "outras") {
    return node.items.some((item) => belongs(entry, item));
  }

  if (node.kind === "sem-categoria") {
    return entry.categoryId === null;
  }

  return entry.categoryId !== null && node.members.includes(entry.categoryId);
}

export type BuildMonthModelInput = {
  accountIds: readonly string[];
  categories: readonly CategoriaResponse[];
  items: readonly ConsultaTransacaoItem[];
  month: string;
  onlyRealized: boolean;
};

export function buildMonthModel({
  accountIds,
  categories,
  items,
  month,
  onlyRealized,
}: BuildMonthModelInput): MonthModel {
  const window = monthWindow(month);
  const windowSet = new Set(window);
  const categoryIds = new Set(categories.map((category) => category.id));
  const tree = buildCategoryTree(
    [...categories].toSorted((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
  );
  const entries = toLedgerEntries({
    accountIds,
    categoryIds,
    items,
    months: windowSet,
    onlyRealized,
  });
  const monthEntries = entries.filter((entry) => entry.month === month);
  const rawRoots = {
    entrada: buildSideRoots(tree, monthEntries, "entrada"),
    saida: buildSideRoots(tree, monthEntries, "saida"),
  };
  const entriesTotal = sumBy(
    monthEntries.filter((entry) => entry.side === "entrada"),
    (entry) => entry.value,
  );
  const expensesTotal = sumBy(
    monthEntries.filter((entry) => entry.side === "saida"),
    (entry) => entry.value,
  );
  const result = roundMoney(entriesTotal - expensesTotal);
  const entriesOf = (node: SummaryNode, entryMonth: string) =>
    entries
      .filter((entry) => entry.month === entryMonth && entry.side === node.side)
      .filter((entry) => belongs(entry, node))
      .toSorted(
        (a, b) =>
          a.date.localeCompare(b.date) || a.description.localeCompare(b.description, "pt-BR"),
      );

  return {
    empty: monthEntries.length === 0,
    entriesOf,
    findNode: (side, categoryId) => findIn(rawRoots[side], categoryId),
    month,
    monthly: window.map((windowMonth) => ({
      entries: sumBy(
        entries.filter((entry) => entry.month === windowMonth && entry.side === "entrada"),
        (entry) => entry.value,
      ),
      expenses: sumBy(
        entries.filter((entry) => entry.month === windowMonth && entry.side === "saida"),
        (entry) => entry.value,
      ),
      month: windowMonth,
    })),
    palette: buildPalette(tree),
    pathTo: (side, categoryId) => pathIn(rawRoots[side], categoryId) ?? [],
    rawRoots,
    roots: {
      entrada: applyIncomeRoots(rawRoots.entrada, rawRoots.saida),
      saida: applySingleRoot(rawRoots.saida),
    },
    totals: {
      entries: entriesTotal,
      expenses: expensesTotal,
      result,
      resultPercent: entriesTotal > 0 ? roundMoney((result / entriesTotal) * 100) : null,
    },
    valueInMonth: (node, valueMonth) => sumBy(entriesOf(node, valueMonth), (entry) => entry.value),
    window,
  };
}
