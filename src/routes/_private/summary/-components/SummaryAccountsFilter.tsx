import { CheckboxGroup, Dialog, DialogTrigger } from "react-aria-components";

import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown";
import { WalletIcon } from "@phosphor-icons/react/dist/csr/Wallet";

import { Button } from "../../../../components/Button";
import { Checkbox } from "../../../../components/fields/Checkbox";
import { Popover } from "../../../../components/primitives/listbox/Popover";
import { type ContaResponse } from "../../../../services/accounts/contracts";

type SummaryAccountsFilterProps = {
  accounts: readonly ContaResponse[];
  /** Ids das contas consideradas; lista vazia significa todas. */
  selectedIds: readonly string[];
  onChange: (selectedIds: string[]) => void;
};

/**
 * Filtro de contas do Resumo. Mostra quantas contas estão marcadas. Lista vazia na URL significa
 * todas: ao marcar todas, a lista volta a vazia. Não pode ficar sem nenhuma conta marcada.
 */
export function SummaryAccountsFilter({
  accounts,
  onChange,
  selectedIds,
}: SummaryAccountsFilterProps) {
  const allIds = accounts.map((account) => account.id);
  const checkedIds =
    selectedIds.length === 0 ? allIds : selectedIds.filter((id) => allIds.includes(id));
  const allChecked = checkedIds.length === allIds.length;
  const someChecked = checkedIds.length > 0 && !allChecked;
  const triggerLabel = describeSelection(allChecked, checkedIds.length);

  const applySelection = (next: string[]) => {
    if (next.length === 0) {
      return;
    }

    onChange(next.length === allIds.length ? [] : next);
  };

  return (
    <DialogTrigger>
      <Button
        aria-label={`Contas: ${triggerLabel}`}
        className="w-full justify-between md:w-auto"
        leadingIcon={<WalletIcon aria-hidden="true" />}
        trailingIcon={<CaretDownIcon aria-hidden="true" />}
        variant="secondary"
      >
        <span className="min-w-0 truncate">
          <span className="text-muted">Contas: </span>
          {triggerLabel}
        </span>
      </Button>
      <Popover placement="bottom start">
        <Dialog aria-label="Contas do resumo" className="flex flex-col gap-1 p-3 outline-none">
          <Checkbox
            isIndeterminate={someChecked}
            isSelected={allChecked}
            onChange={(checked) => applySelection(checked ? allIds : [])}
          >
            Todas as contas
          </Checkbox>
          <div className="my-1 h-px bg-border" role="presentation" />
          <CheckboxGroup
            aria-label="Contas"
            className="flex flex-col gap-1"
            onChange={applySelection}
            value={checkedIds}
          >
            {accounts.map((account) => (
              <Checkbox key={account.id} value={account.id}>
                {account.ativo ? account.nome : `${account.nome} (inativa)`}
              </Checkbox>
            ))}
          </CheckboxGroup>
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}

function describeSelection(allChecked: boolean, checkedCount: number) {
  if (allChecked) {
    return "Todas as contas";
  }

  return `${checkedCount} ${checkedCount === 1 ? "conta" : "contas"}`;
}
