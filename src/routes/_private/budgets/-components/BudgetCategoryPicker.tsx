import { useMemo, useState } from "react";

import { XIcon } from "@phosphor-icons/react/dist/csr/X";

import { Button } from "../../../../components/Button";
import { Select, SelectItem } from "../../../../components/fields/Select";
import { InlineMessage } from "../../../../components/InlineMessage";
import { createCategoryIndex } from "./budget-categories";

import type { CategoriaResponse } from "../../../../services/categories/contracts";

type BudgetCategoryPickerProps = {
  categories: readonly CategoriaResponse[];
  errorMessage?: string;
  isDisabled?: boolean;
  onChange: (categoryIds: string[]) => void;
  selectedIds: string[];
};

function getRemovedMessage(removedNames: string[], parentName: string) {
  const names = removedNames.join(", ");

  return removedNames.length === 1
    ? `${names} foi removida da lista, pois ${parentName} já inclui essa categoria.`
    : `${names} foram removidas da lista, pois ${parentName} já inclui essas categorias.`;
}

/**
 * Seleção de categorias do orçamento. Só categorias ativas entram pela busca; uma categoria inativa
 * já associada continua na lista, marcada como inativa. Escolher uma categoria inclui as
 * descendentes, que ficam indisponíveis, e remove as descendentes já escolhidas.
 */
export function BudgetCategoryPicker({
  categories,
  errorMessage,
  isDisabled,
  onChange,
  selectedIds,
}: BudgetCategoryPickerProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const index = useMemo(() => createCategoryIndex(categories), [categories]);

  const addCategory = (id: string) => {
    const category = index.get(id);

    if (!category) {
      return;
    }

    const removedIds = selectedIds.filter(
      (selectedId) => index.findSelectedAncestor(selectedId, [id]) !== undefined,
    );
    const removedNames = removedIds.map((removedId) => index.get(removedId)?.nome ?? removedId);

    setNotice(removedNames.length > 0 ? getRemovedMessage(removedNames, category.nome) : null);
    onChange([...selectedIds.filter((selectedId) => !removedIds.includes(selectedId)), id]);
  };

  const removeCategory = (id: string) => {
    setNotice(null);
    onChange(selectedIds.filter((selectedId) => selectedId !== id));
  };

  return (
    <div className="grid gap-2">
      <Select
        description="Subcategorias são incluídas automaticamente."
        errorMessage={errorMessage}
        isDisabled={isDisabled}
        isRequired
        isSearchable
        label="Categorias"
        onChange={(key) => {
          if (typeof key === "string") {
            addCategory(key);
          }
        }}
        placeholder="Adicionar categoria"
        value={null}
      >
        {index.activeCategories.map((category) => {
          const ancestor = index.findSelectedAncestor(category.id, selectedIds);
          const isSelected = selectedIds.includes(category.id);

          return (
            <SelectItem
              id={category.id}
              isDisabled={isSelected || ancestor !== undefined}
              key={category.id}
              textValue={index.path(category.id) ?? category.nome}
            >
              {index.path(category.id) ?? category.nome}
              {ancestor && (
                <span className="text-caption text-muted"> · incluída por {ancestor.nome}</span>
              )}
              {isSelected && <span className="text-caption text-muted"> · adicionada</span>}
            </SelectItem>
          );
        })}
      </Select>

      {notice && <InlineMessage tone="warning">{notice}</InlineMessage>}

      {selectedIds.length > 0 && (
        <ul
          aria-label="Categorias do orçamento"
          className="m-0 grid list-none gap-1 rounded-control border border-border p-1"
        >
          {selectedIds.map((id) => {
            const category = index.get(id);
            const name = category?.nome ?? id;

            return (
              <li
                className="flex min-h-10 items-center gap-2 rounded-sm px-3 text-body hover:bg-surface-muted"
                key={id}
              >
                <span className="min-w-0 flex-1 truncate text-foreground">
                  {index.path(id) ?? name}
                </span>
                {index.hasChildren(id) && (
                  <span className="text-caption text-muted">+ subcategorias</span>
                )}
                {category && !category.ativo && (
                  <span className="rounded-sm border border-warning bg-warning-soft px-1 text-caption text-warning">
                    inativa
                  </span>
                )}
                <Button
                  aria-label={`Remover ${name}`}
                  className="max-md:[--button-height:var(--spacing-touch)]"
                  isDisabled={isDisabled}
                  isIconOnly
                  onPress={() => removeCategory(id)}
                  size="sm"
                  variant="ghost"
                >
                  <XIcon aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
