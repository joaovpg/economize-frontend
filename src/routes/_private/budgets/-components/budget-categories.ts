import type { OrcamentoResponse } from "../../../../services/budgets/contracts";
import type { CategoriaResponse } from "../../../../services/categories/contracts";

export type CategoryIndex = {
  /**
   * Categorias ativas, as únicas que podem ser adicionadas a um orçamento, ordenadas pelo caminho
   * completo para que cada subcategoria apareça logo abaixo da categoria pai.
   */
  activeCategories: CategoriaResponse[];
  /** Filhos diretos, ativos e inativos, em ordem alfabética. */
  children: (id: string) => readonly CategoriaResponse[];
  get: (id: string) => CategoriaResponse | undefined;
  /** Caminho completo, como "Alimentação › Restaurantes", ou undefined para id desconhecido. */
  path: (id: string) => string | undefined;
  hasChildren: (id: string) => boolean;
  /** Categoria escolhida que inclui `id` como descendente, se houver. */
  findSelectedAncestor: (
    id: string,
    selectedIds: readonly string[],
  ) => CategoriaResponse | undefined;
};

/** Índice das categorias para consultas de hierarquia; a lista vem do cache de categorias. */
export function createCategoryIndex(categories: readonly CategoriaResponse[]): CategoryIndex {
  const byId = new Map(categories.map((category) => [category.id, category] as const));
  const childrenByParent = new Map<string, CategoriaResponse[]>();

  for (const category of categories.toSorted((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))) {
    const parentId = category.categoriaPaiId;

    if (!parentId || !byId.has(parentId)) {
      continue;
    }

    const siblings = childrenByParent.get(parentId);

    if (siblings) {
      siblings.push(category);
    } else {
      childrenByParent.set(parentId, [category]);
    }
  }

  // Da categoria mais próxima até a raiz. O conjunto de visitados protege contra ciclos nos dados.
  const getAncestors = (id: string) => {
    const ancestors: CategoriaResponse[] = [];
    const visited = new Set([id]);
    let parentId = byId.get(id)?.categoriaPaiId ?? null;

    while (parentId && !visited.has(parentId)) {
      const parent = byId.get(parentId);

      if (!parent) {
        break;
      }

      ancestors.push(parent);
      visited.add(parentId);
      parentId = parent.categoriaPaiId ?? null;
    }

    return ancestors;
  };

  const getPath = (id: string) => {
    const category = byId.get(id);

    if (!category) {
      return undefined;
    }

    return [...getAncestors(id).toReversed(), category].map((item) => item.nome).join(" › ");
  };

  const activeCategories = categories
    .filter((category) => category.ativo)
    .map((category) => ({ category, path: getPath(category.id) ?? category.nome }))
    .toSorted((a, b) => a.path.localeCompare(b.path, "pt-BR"))
    .map(({ category }) => category);

  return {
    activeCategories,
    children: (id) => childrenByParent.get(id) ?? [],
    get: (id) => byId.get(id),
    findSelectedAncestor: (id, selectedIds) =>
      getAncestors(id).find((ancestor) => selectedIds.includes(ancestor.id)),
    hasChildren: (id) => childrenByParent.has(id),
    path: getPath,
  };
}

export type BudgetCategoryDescendant = {
  id: string;
  /** Também escolhida diretamente no orçamento. */
  isSelected: boolean;
  label: string;
  path: string;
};

/** Uma categoria escolhida no orçamento e os descendentes que ela inclui automaticamente. */
export type BudgetCategoryGroup = {
  id: string;
  /** Nome exibido. Com nomes repetidos entre as escolhidas, recebe o pai entre parênteses. */
  label: string;
  /** Caminho completo, como "Gastos esporádicos › Presentes". */
  path: string;
  /** Descendentes, em ordem de árvore, inclusive os inativos. */
  descendants: BudgetCategoryDescendant[];
};

export type BudgetCategorySummary = {
  groups: BudgetCategoryGroup[];
  /** Categorias distintas cobertas pelo orçamento: as escolhidas mais os descendentes. */
  totalCount: number;
};

const TOOLTIP_NAMES_LIMIT = 5;

/** Texto do tooltip nativo: caminho completo e, se houver, os descendentes incluídos. */
export function describeBudgetCategoryGroup(group: BudgetCategoryGroup) {
  if (group.descendants.length === 0) {
    return group.path;
  }

  const names = group.descendants.slice(0, TOOLTIP_NAMES_LIMIT).map((item) => item.label);
  const rest = group.descendants.length - names.length;
  const more = rest > 0 ? ` e mais ${rest}` : "";

  return `${group.path}\nInclui: ${names.join(", ")}${more}`;
}

function collectDescendants(
  index: CategoryIndex,
  parentId: string,
  selectedIds: ReadonlySet<string>,
  visited: Set<string>,
): BudgetCategoryDescendant[] {
  const descendants: BudgetCategoryDescendant[] = [];

  for (const child of index.children(parentId)) {
    if (visited.has(child.id)) {
      continue;
    }

    visited.add(child.id);
    descendants.push({
      id: child.id,
      isSelected: selectedIds.has(child.id),
      label: child.nome,
      path: index.path(child.id) ?? child.nome,
    });
    descendants.push(...collectDescendants(index, child.id, selectedIds, visited));
  }

  return descendants;
}

export function buildBudgetCategorySummary(
  budget: OrcamentoResponse,
  index: CategoryIndex,
): BudgetCategorySummary {
  const selectedIds = new Set(budget.categorias.map((category) => category.id));
  const entries = budget.categorias.map((category) => {
    const current = index.get(category.id);

    return {
      id: category.id,
      name: current?.nome ?? category.nome,
      parentId: current?.categoriaPaiId ?? null,
    };
  });

  const groups = entries.map((entry): BudgetCategoryGroup => {
    const parentName = entry.parentId ? index.get(entry.parentId)?.nome : undefined;
    const isRepeated = entries.some((other) => other !== entry && other.name === entry.name);

    return {
      descendants: collectDescendants(index, entry.id, selectedIds, new Set([entry.id])),
      id: entry.id,
      label: isRepeated && parentName ? `${entry.name} (${parentName})` : entry.name,
      path: index.path(entry.id) ?? entry.name,
    };
  });

  const covered = new Set([
    ...selectedIds,
    ...groups.flatMap((group) => group.descendants.map((descendant) => descendant.id)),
  ]);

  return { groups, totalCount: covered.size };
}
