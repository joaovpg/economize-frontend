import { type ReactNode, type RefObject } from "react";

import { FunnelIcon } from "@phosphor-icons/react/dist/csr/Funnel";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";

import { Button } from "../../../../components/Button";
import { Card } from "../../../../components/Card";
import { FilterChip } from "../../../../components/FilterChip";
import { Modal, ModalHeader, ModalTitle } from "../../../../components/Modal";
import { MonthYearFilter } from "../../../../components/MonthYearFilter";
import { PageContainer } from "../../../../components/PageContainer";
import { PageHeading } from "../../../../components/PageHeading";
import { TransactionFilters } from "../../../../components/TransactionFilters";
import {
  allAccountsFilterValue,
  getMonthLabel,
  type TransactionFilterFormData,
  type TransactionSearch,
} from "../../../../lib/transaction-filters";
import { type TransactionMonth } from "../../../../lib/transaction-month";
import { type ContaResponse } from "../../../../services/accounts/contracts";
import { type CategoriaResponse } from "../../../../services/categories/contracts";
import {
  type ConsultaTransacaoItem,
  type ConsultaTransacoesResponse,
} from "../../../../services/transactions/contracts";
import { TransactionBalanceCard } from "./TransactionBalanceCard";
import { TransactionTable } from "./TransactionTable";

type TransactionsViewProps = {
  accounts: readonly ContaResponse[];
  categories: readonly CategoriaResponse[];
  data: ConsultaTransacoesResponse;
  feedback: string | null;
  filterTriggerRef: RefObject<HTMLButtonElement | null>;
  hasTransactionScope: boolean;
  isFiltersOpen: boolean;
  items: readonly ConsultaTransacaoItem[];
  onApplyFilters: (values: TransactionFilterFormData) => void;
  onClearFilters: () => void;
  onCloseFilters: () => void;
  onDelete: (target: ConsultaTransacaoItem) => void;
  onEdit: (target: ConsultaTransacaoItem) => void;
  onMonthChange: (month: TransactionMonth) => void;
  onOpenCreation: () => void;
  onOpenFilters: () => void;
  onSearchChange: (search: string) => void;
  openingBalance: number;
  search: TransactionSearch;
  selectedMonth: TransactionMonth;
};

function TransactionsHeader({
  data,
  filterTriggerRef,
  isFiltersOpen,
  onMonthChange,
  onOpenCreation,
  onOpenFilters,
  search,
  selectedMonth,
}: Readonly<
  Pick<
    TransactionsViewProps,
    | "data"
    | "filterTriggerRef"
    | "isFiltersOpen"
    | "onMonthChange"
    | "onOpenCreation"
    | "onOpenFilters"
    | "search"
    | "selectedMonth"
  >
>) {
  return (
    <>
      <header className="flex flex-col items-start gap-4 md:flex-row md:items-end md:justify-between md:gap-5">
        <PageHeading
          description={<>Movimentações de {getMonthLabel(data.inicio)}.</>}
          id="transactions-title"
          title="Transações"
        />
        <div className="grid w-full gap-2 md:flex md:w-auto md:flex-wrap md:items-center md:justify-end">
          <MonthYearFilter
            className="w-full md:w-auto"
            onChange={onMonthChange}
            value={selectedMonth}
          />
          <Button
            className="w-full md:w-auto"
            leadingIcon={<PlusIcon aria-hidden="true" />}
            onPress={onOpenCreation}
          >
            Nova movimentação
          </Button>
          <Button
            className="hidden! max-lg:inline-flex!"
            ref={filterTriggerRef}
            aria-controls="transactions-filters"
            aria-expanded={isFiltersOpen}
            leadingIcon={<FunnelIcon aria-hidden="true" />}
            onPress={onOpenFilters}
            variant="secondary"
          >
            Mais filtros
          </Button>
        </div>
      </header>
      {(search.categories.length > 0 ||
        search.q.trim().length > 0 ||
        (search.accounts.length > 0 && !search.accounts.includes(allAccountsFilterValue))) && (
        <section aria-label="Filtros ativos" className="flex flex-wrap gap-2">
          {search.categories.length > 0 && <FilterChip>Categorias selecionadas</FilterChip>}
          {search.q.trim().length > 0 && <FilterChip>Busca: {search.q}</FilterChip>}
          {search.accounts.length > 0 && !search.accounts.includes(allAccountsFilterValue) && (
            <FilterChip>Contas selecionadas</FilterChip>
          )}
        </section>
      )}
    </>
  );
}

function TransactionList({
  accounts,
  categories,
  items,
  onDelete,
  onEdit,
  openingBalance,
  showOpeningBalance,
  balanceLabel,
  title,
}: Pick<TransactionsViewProps, "accounts" | "categories" | "items" | "onDelete" | "onEdit"> & {
  balanceLabel: string;
  openingBalance: number;
  showOpeningBalance: boolean;
  title: string;
}) {
  return (
    <Card as="section" aria-labelledby="transactions-list-title">
      <TransactionTable
        accounts={accounts}
        categories={categories}
        items={items}
        onDelete={onDelete}
        onEdit={onEdit}
        openingBalance={openingBalance}
        showOpeningBalance={showOpeningBalance}
        balanceLabel={balanceLabel}
        title={title}
      />
    </Card>
  );
}

function FiltersRail({
  accounts,
  categories,
  hasTransactionScope,
  isFiltersOpen,
  onApplyFilters,
  onClearFilters,
  onCloseFilters,
  onSearchChange,
  search,
}: Pick<
  TransactionsViewProps,
  | "accounts"
  | "categories"
  | "hasTransactionScope"
  | "isFiltersOpen"
  | "onApplyFilters"
  | "onClearFilters"
  | "onCloseFilters"
  | "onSearchChange"
  | "search"
>) {
  return (
    <TransactionFilters
      ariaLabel="Filtros de transações"
      applyOnChange
      accounts={accounts}
      categories={categories}
      disablePreviousBalance={hasTransactionScope}
      filterId="transactions-filters"
      isOpen={isFiltersOpen}
      onApply={onApplyFilters}
      onClear={onClearFilters}
      onClose={onCloseFilters}
      onSearchChange={onSearchChange}
      presentation="sidebar"
      showMonth={false}
      value={search}
    />
  );
}

function MobileFilterModal({
  accounts,
  categories,
  hasTransactionScope,
  isFiltersOpen,
  onApplyFilters,
  onClearFilters,
  onClose,
  onSearchChange,
  search,
}: Pick<
  TransactionsViewProps,
  | "accounts"
  | "categories"
  | "hasTransactionScope"
  | "isFiltersOpen"
  | "onApplyFilters"
  | "onClearFilters"
  | "onSearchChange"
  | "search"
> & { onClose: () => void }) {
  return (
    <Modal
      aria-label="Filtros de transações"
      isDismissable
      isOpen={isFiltersOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="md"
    >
      <ModalHeader closeLabel="Fechar filtros">
        <ModalTitle>Filtros</ModalTitle>
      </ModalHeader>
      <TransactionFilters
        ariaLabel="Filtros avançados de transações"
        applyOnChange
        accounts={accounts}
        categories={categories}
        disablePreviousBalance={hasTransactionScope}
        filterId="transactions-filters-modal"
        isOpen
        onApply={onApplyFilters}
        onClear={onClearFilters}
        onClose={onClose}
        onSearchChange={onSearchChange}
        presentation="modal"
        showMonth={false}
        value={search}
      />
    </Modal>
  );
}

function TransactionsFrame({
  children,
  props,
}: {
  children: ReactNode;
  props: TransactionsViewProps;
}) {
  return (
    <>
      <PageContainer aria-labelledby="transactions-title">
        <div className="grid min-w-0 max-lg:items-start lg:grid-cols-[var(--spacing-sidebar)_minmax(0,1fr)] lg:gap-x-8">
          <div className="hidden lg:block">
            <FiltersRail {...props} />
          </div>
          <div className="flex min-w-0 flex-col gap-6 lg:gap-8">{children}</div>
        </div>
      </PageContainer>
      <div className="lg:hidden">
        <MobileFilterModal {...props} onClose={props.onCloseFilters} />
      </div>
    </>
  );
}

export function TransactionsView(props: Readonly<TransactionsViewProps>) {
  const showOpeningBalance = props.search.includePreviousBalance && !props.hasTransactionScope;
  const openingBalance = showOpeningBalance ? props.openingBalance : 0;
  const isScenario = !showOpeningBalance;
  const unfilteredBalanceLabel = isScenario ? "Acumulado do mês" : "Saldo do dia";
  const balanceLabel = props.hasTransactionScope ? "Acumulado do recorte" : unfilteredBalanceLabel;

  return (
    <TransactionsFrame props={props}>
      <TransactionsHeader {...props} />
      <TransactionBalanceCard
        accountIds={props.search.accounts.filter((id) => id !== allAccountsFilterValue)}
        accounts={props.accounts}
        data={props.data}
        hasTransactionScope={props.hasTransactionScope}
        items={props.items}
        openingBalance={openingBalance}
        showOpeningBalance={showOpeningBalance}
      />
      {props.feedback && <p className="m-0 text-body text-success">{props.feedback}</p>}
      <TransactionList
        accounts={props.accounts}
        categories={props.categories}
        items={props.items}
        onDelete={props.onDelete}
        onEdit={props.onEdit}
        openingBalance={openingBalance}
        showOpeningBalance={showOpeningBalance}
        balanceLabel={balanceLabel}
        title="Movimentações"
      />
    </TransactionsFrame>
  );
}
