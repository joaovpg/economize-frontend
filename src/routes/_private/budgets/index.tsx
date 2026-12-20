import { useMemo, useState } from "react";

import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { z } from "zod";

import { Button } from "../../../components/Button";
import { Card } from "../../../components/Card";
import { InlineMessage } from "../../../components/InlineMessage";
import { MonthYearFilter } from "../../../components/MonthYearFilter";
import { PageContainer } from "../../../components/PageContainer";
import { PageHeading } from "../../../components/PageHeading";
import {
  getCurrentYearMonth,
  parseTransactionMonth,
  toYearMonth,
  yearMonthSchema,
  type TransactionMonth,
} from "../../../lib/transaction-month";
import { budgetsQueryOptions } from "../../../services/budgets/queries";
import { categoriesQueryOptions } from "../../../services/categories/queries";
import { createCategoryIndex } from "./-components/budget-categories";
import { BudgetCard, type BudgetActions } from "./-components/BudgetCard";
import { BudgetDeleteModal } from "./-components/BudgetDeleteModal";
import { BudgetFormModal } from "./-components/BudgetFormModal";
import { BudgetHistoryModal } from "./-components/BudgetHistoryModal";
import { BudgetsEmptyState } from "./-components/BudgetsEmptyState";

import type { OrcamentoResponse } from "../../../services/budgets/contracts";

const budgetsRoute = getRouteApi("/_private/budgets/");

const budgetRouteSearchSchema = z.object({
  month: yearMonthSchema.catch(getCurrentYearMonth).default(getCurrentYearMonth),
});

type BudgetDialog =
  | { budget: OrcamentoResponse | null; kind: "form" }
  | { budget: OrcamentoResponse; kind: "delete" }
  | { budget: OrcamentoResponse; kind: "history" }
  | null;

function BudgetsPage() {
  const search = budgetsRoute.useSearch();
  const navigate = budgetsRoute.useNavigate();
  const selectedMonth = parseTransactionMonth(search.month);
  const { data: budgets } = useSuspenseQuery(budgetsQueryOptions({ mes: search.month }));
  const { data: categories } = useSuspenseQuery(categoriesQueryOptions());
  const [dialog, setDialog] = useState<BudgetDialog>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const categoryIndex = useMemo(() => createCategoryIndex(categories), [categories]);
  const sortedBudgets = useMemo(
    () => budgets.toSorted((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [budgets],
  );
  const openDialog = (next: NonNullable<BudgetDialog>) => {
    setFeedback(null);
    setDialog(next);
  };
  const actions: BudgetActions = {
    onDelete: (budget) => openDialog({ budget, kind: "delete" }),
    onEdit: (budget) => openDialog({ budget, kind: "form" }),
    onHistory: (budget) => openDialog({ budget, kind: "history" }),
  };
  const handleCreate = () => openDialog({ budget: null, kind: "form" });
  const closeDialog = () => setDialog(null);
  const handleSaved = (message: string) => {
    setDialog(null);
    setFeedback(message);
  };
  const handleMonthChange = (month: TransactionMonth) => {
    void navigate({
      search: (current) => ({
        ...current,
        month: toYearMonth(month),
      }),
    });
  };

  return (
    <>
      <PageContainer aria-labelledby="budgets-title">
        <header className="flex flex-col items-start gap-4 md:flex-row md:items-end md:justify-between md:gap-5">
          <PageHeading
            description="Defina limites de gasto por objetivo e acompanhe o consumo de cada período."
            id="budgets-title"
            title="Orçamentos"
          />
          <div className="grid w-full gap-2 md:flex md:w-auto md:flex-wrap md:items-center md:justify-end">
            <MonthYearFilter
              className="w-full md:w-auto"
              onChange={handleMonthChange}
              value={selectedMonth}
            />
            <Button
              className="w-full md:w-auto"
              leadingIcon={<PlusIcon aria-hidden="true" />}
              onPress={handleCreate}
            >
              Novo orçamento
            </Button>
          </div>
        </header>

        {feedback && <InlineMessage>{feedback}</InlineMessage>}

        {sortedBudgets.length === 0 ? (
          <Card>
            <BudgetsEmptyState onCreate={handleCreate} />
          </Card>
        ) : (
          // Mobile first: 1 coluna no celular, 2 no tablet (md) e 4 no desktop (lg).
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {sortedBudgets.map((budget) => (
              <BudgetCard
                actions={actions}
                budget={budget}
                categoryIndex={categoryIndex}
                key={budget.id}
                selectedMonth={selectedMonth}
              />
            ))}
          </div>
        )}
      </PageContainer>

      {dialog?.kind === "form" && (
        <BudgetFormModal
          budget={dialog.budget}
          categories={categories}
          onClose={closeDialog}
          onSaved={handleSaved}
        />
      )}
      {dialog?.kind === "delete" && (
        <BudgetDeleteModal budget={dialog.budget} onClose={closeDialog} onDeleted={handleSaved} />
      )}
      {dialog?.kind === "history" && (
        <BudgetHistoryModal
          budget={dialog.budget}
          onClose={closeDialog}
          selectedMonth={selectedMonth}
        />
      )}
    </>
  );
}

export const Route = createFileRoute("/_private/budgets/")({
  component: BudgetsPage,
  loaderDeps: ({ search }) => ({ month: search.month }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.query(budgetsQueryOptions({ mes: deps.month })),
      context.queryClient.query(categoriesQueryOptions()),
    ]),
  validateSearch: budgetRouteSearchSchema,
});
