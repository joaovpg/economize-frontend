import { Checkbox } from "../../../../components/fields/Checkbox";
import { RadioGroup, RadioItem } from "../../../../components/fields/RadioGroup";
import { Select, SelectItem } from "../../../../components/fields/Select";
import { Description } from "../../../../components/primitives/field/Description";
import { buildCategoryTree, type CategoryTreeNode } from "../../../../lib/category-tree";
import { type ContaResponse } from "../../../../services/accounts/contracts";
import { type CategoriaResponse } from "../../../../services/categories/contracts";
import {
  type TransactionSituation,
  type TransactionType,
} from "../../../../services/transactions/shared";
import { cn } from "../../../../utils/tailwind";

const NO_ACCOUNT_OPTION = "__no_active_account__";
const NO_CATEGORY_OPTION = "__no_category__";

type AccountSelectProps = {
  accounts: readonly ContaResponse[];
  isRequired?: boolean;
  currency?: string;
  description?: string;
  errorMessage?: string;
  excludedAccountId?: string;
  includeSelectedInactive?: boolean;
  isDisabled?: boolean;
  label: string;
  name?: string;
  onBlur?: () => void;
  onChange: (value: string) => void;
  value?: string;
};

export function AccountSelect({
  accounts,
  currency,
  isRequired = false,
  description,
  errorMessage,
  excludedAccountId,
  includeSelectedInactive = false,
  isDisabled = false,
  label,
  name,
  onBlur,
  onChange,
  value,
}: AccountSelectProps) {
  const options = accounts.filter(
    (account) =>
      (account.ativo || (includeSelectedInactive && account.id === value)) &&
      account.id !== excludedAccountId &&
      (currency === undefined || account.moeda === currency),
  );
  const hasOptions = options.length > 0;

  return (
    <Select
      className="min-w-0"
      description={description}
      errorMessage={errorMessage}
      isDisabled={isDisabled || !hasOptions}
      isRequired={isRequired}
      isSearchable
      label={label}
      name={name}
      onBlur={onBlur}
      onChange={(nextValue) => onChange(nextValue === null ? "" : String(nextValue))}
      placeholder={hasOptions ? "Selecione uma conta" : "Nenhuma conta disponível"}
      value={value || null}
    >
      {hasOptions ? (
        options.map((account) => (
          <SelectItem
            id={account.id}
            key={account.id}
            textValue={`${account.nome} (${account.moeda})`}
          >
            <span className="flex min-w-0 items-center justify-between gap-3">
              <span className="truncate">{account.nome}</span>
              <span className="shrink-0 text-caption text-muted">
                {account.moeda}
                {!account.ativo && " · inativa"}
              </span>
            </span>
          </SelectItem>
        ))
      ) : (
        <SelectItem id={NO_ACCOUNT_OPTION} isDisabled textValue="Nenhuma conta disponível">
          Nenhuma conta disponível
        </SelectItem>
      )}
    </Select>
  );
}

type CategorySelectProps = {
  categories: readonly CategoriaResponse[];
  errorMessage?: string;
  includeSelectedInactive?: boolean;
  isDisabled?: boolean;
  label?: string;
  name?: string;
  onBlur?: () => void;
  onChange: (value: string | null) => void;
  value?: string | null;
};

type CategorySelectOption = {
  category: CategoriaResponse;
  depth: number;
  path: string;
};

const categoryNameCollator = new Intl.Collator("pt-BR", { sensitivity: "base" });

function flattenCategoryOptions(
  nodes: readonly CategoryTreeNode<CategoriaResponse>[],
  ancestorNames: readonly string[] = [],
): CategorySelectOption[] {
  const sortedNodes = nodes.toSorted((left, right) =>
    categoryNameCollator.compare(left.nome, right.nome),
  );

  return sortedNodes.flatMap((node) => {
    const pathParts = [...ancestorNames, node.nome];
    const option: CategorySelectOption = {
      category: node,
      depth: ancestorNames.length,
      path: pathParts.join(" › "),
    };

    return [option].concat(flattenCategoryOptions(node.children, pathParts));
  });
}

export function CategorySelect({
  categories,
  errorMessage,
  includeSelectedInactive = false,
  isDisabled = false,
  label = "Categoria",
  name,
  onBlur,
  onChange,
  value,
}: CategorySelectProps) {
  const activeCategories = categories.filter(
    (category) => category.ativo || (includeSelectedInactive && category.id === value),
  );
  const categoryOptions = flattenCategoryOptions(buildCategoryTree(activeCategories));

  return (
    <Select
      className="min-w-0"
      errorMessage={errorMessage}
      isDisabled={isDisabled}
      isSearchable
      label={label}
      name={name}
      onBlur={onBlur}
      onChange={(nextValue) =>
        onChange(
          nextValue === null || String(nextValue) === NO_CATEGORY_OPTION ? null : String(nextValue),
        )
      }
      value={value ?? NO_CATEGORY_OPTION}
      placeholder="Sem categoria"
    >
      <SelectItem id={NO_CATEGORY_OPTION} textValue="Sem categoria">
        Sem categoria
      </SelectItem>
      {categoryOptions.map(({ category, depth, path }) => {
        const textValue = `${path}${category.ativo ? "" : " (inativa)"}`;

        return (
          <SelectItem
            aria-label={textValue}
            id={category.id}
            key={category.id}
            textValue={textValue}
          >
            <span className="block min-w-0 truncate" title={textValue}>
              {`${"— ".repeat(depth)}${category.nome}`}
              {!category.ativo && " · inativa"}
            </span>
          </SelectItem>
        );
      })}
    </Select>
  );
}

type Choice<T extends string> = {
  label: string;
  value: T;
};

function getChoiceValue<T extends string>(choices: readonly Choice<T>[], value: string) {
  return choices.find((choice) => choice.value === value)?.value;
}

const transactionTypeChoices = [
  { label: "Despesa", value: "DESPESA" },
  { label: "Receita", value: "RECEITA" },
] satisfies readonly Choice<TransactionType>[];

export function TransactionTypeField({
  focusOnOpen = false,
  isDisabled = false,
  isRequired = false,
  onChange,
  value,
}: {
  focusOnOpen?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  onChange: (value: TransactionType) => void;
  value: TransactionType;
}) {
  return (
    <RadioGroup
      orientation="horizontal"
      isDisabled={isDisabled}
      isRequired={isRequired}
      label="Tipo"
      name="tipo"
      onChange={(nextValue) => {
        const nextType = getChoiceValue(transactionTypeChoices, nextValue);

        if (nextType !== undefined) {
          onChange(nextType);
        }
      }}
      value={value}
    >
      {transactionTypeChoices.map((choice) => (
        <RadioItem
          focusOnOpen={focusOnOpen && choice.value === value}
          key={choice.value}
          value={choice.value}
        >
          {choice.label}
        </RadioItem>
      ))}
    </RadioGroup>
  );
}

/**
 * Marcado grava `EFETIVADA`; desmarcado grava `PLANEJADA`. Cartão largo, com o mesmo tom do bloco
 * "Repetir", para o checkbox não parecer solto no formulário.
 */
export function TransactionSituationField({
  className,
  description,
  isDisabled = false,
  onChange,
  value,
}: {
  className?: string;
  description?: string;
  isDisabled?: boolean;
  onChange: (value: TransactionSituation) => void;
  value: TransactionSituation;
}) {
  return (
    <div
      className={cn(
        "grid min-w-0 gap-1 rounded-control border border-border bg-surface-muted px-3 py-3",
        className,
      )}
    >
      <div className="flex min-h-8 items-center">
        <Checkbox
          isDisabled={isDisabled}
          isSelected={value === "EFETIVADA"}
          onChange={(isSelected) => onChange(isSelected ? "EFETIVADA" : "PLANEJADA")}
        >
          Efetivada
        </Checkbox>
      </div>
      <Description className="ml-6">
        {value === "EFETIVADA"
          ? "Movimentação já realizada."
          : "Marque se já aconteceu; sem marcar, fica planejada."}
      </Description>
      {description && <Description className="ml-6">{description}</Description>}
    </div>
  );
}
