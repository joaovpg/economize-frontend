import { Switch } from "../../../../components/fields/Switch";
import { MonthYearFilter } from "../../../../components/MonthYearFilter";
import { parseTransactionMonth, type TransactionMonth } from "../../../../lib/transaction-month";
import { type ContaResponse } from "../../../../services/accounts/contracts";
import { SummaryAccountsFilter } from "./SummaryAccountsFilter";

type SummaryFiltersProps = {
  accounts: readonly ContaResponse[];
  accountIds: readonly string[];
  month: string;
  onAccountsChange: (accountIds: string[]) => void;
  onMonthChange: (month: TransactionMonth) => void;
  onRealizedChange: (realized: boolean) => void;
  realized: boolean;
};

/**
 * Mês, contas e "Só efetivado". Os três valores vivem na URL; contas e situação não mudam a
 * consulta.
 */
export function SummaryFilters({
  accountIds,
  accounts,
  month,
  onAccountsChange,
  onMonthChange,
  onRealizedChange,
  realized,
}: SummaryFiltersProps) {
  return (
    <div className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-3 md:flex-row md:flex-wrap md:items-center md:gap-x-6 md:gap-y-3 md:p-4">
      <MonthYearFilter
        className="w-full md:w-auto md:max-w-xs"
        onChange={onMonthChange}
        value={parseTransactionMonth(month)}
      />
      <SummaryAccountsFilter
        accounts={accounts}
        onChange={onAccountsChange}
        selectedIds={accountIds}
      />
      <Switch isSelected={realized} onChange={onRealizedChange}>
        Só efetivado
      </Switch>
    </div>
  );
}
