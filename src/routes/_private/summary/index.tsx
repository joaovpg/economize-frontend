import { useMemo, useState } from "react";

import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, getRouteApi, stripSearchParams } from "@tanstack/react-router";

import { toYearMonth, type TransactionMonth } from "../../../lib/transaction-month";
import { accountsQueryOptions } from "../../../services/accounts/queries";
import { categoriesQueryOptions } from "../../../services/categories/queries";
import { buildMonthModel, type Side } from "./-components/summary-model";
import {
  summarySearchSchema,
  summaryStripDefaults,
  summaryTransactionsQueryOptions,
} from "./-components/summary-search";
import { buildSummaryView, type PaintedNode } from "./-components/summary-view";
import { SummaryEntriesDialog } from "./-components/SummaryEntriesDialog";
import { SummaryOthersDialog } from "./-components/SummaryOthersDialog";
import { SummaryView } from "./-components/SummaryView";

const summaryRoute = getRouteApi("/_private/summary/");

type SummaryDialog = { kind: "entries" | "others"; node: PaintedNode } | null;

function SummaryPage() {
  const search = summaryRoute.useSearch();
  const navigate = summaryRoute.useNavigate();
  const { data: transactions } = useSuspenseQuery(summaryTransactionsQueryOptions(search.month));
  const { data: categories } = useSuspenseQuery(categoriesQueryOptions());
  const { data: accounts } = useSuspenseQuery(accountsQueryOptions());
  const [dialog, setDialog] = useState<SummaryDialog>(null);
  const model = useMemo(
    () =>
      buildMonthModel({
        accountIds: search.accounts,
        categories,
        items: transactions.itens,
        month: search.month,
        onlyRealized: search.realized,
      }),
    [categories, search.accounts, search.month, search.realized, transactions.itens],
  );
  const view = useMemo(
    () => buildSummaryView({ categoryId: search.category, model, side: search.side }),
    [model, search.category, search.side],
  );

  // Abrir ou subir uma categoria empilha histórico: o Voltar do navegador volta um nível.
  const openCategory = (categoryId: string | null, side: Side) => {
    void navigate({
      search: (previous) => ({
        ...previous,
        category: categoryId ?? undefined,
        side: categoryId === null ? "saida" : side,
      }),
    });
  };

  const handleSelect = (node: PaintedNode) => {
    if (node.kind === "outras") {
      setDialog({ kind: "others", node });
      return;
    }

    if (node.isLeaf || node.categoryId === null) {
      setDialog({ kind: "entries", node });
      return;
    }

    openCategory(node.categoryId, node.side);
  };

  // Filtros de mês, contas e situação trocam a URL sem criar histórico.
  const replaceSearch = (changes: Partial<typeof search>) => {
    void navigate({ replace: true, search: (previous) => ({ ...previous, ...changes }) });
  };

  return (
    <>
      <SummaryView
        accountIds={search.accounts}
        accounts={accounts}
        model={model}
        month={search.month}
        onAccountsChange={(accountIds) => replaceSearch({ accounts: accountIds })}
        onMonthChange={(month: TransactionMonth) => replaceSearch({ month: toYearMonth(month) })}
        onNavigate={(categoryId) => openCategory(categoryId, search.side)}
        onRealizedChange={(realized) => replaceSearch({ realized })}
        onSelect={handleSelect}
        realized={search.realized}
        view={view}
      />
      {dialog?.kind === "others" && (
        <SummaryOthersDialog
          node={dialog.node}
          onClose={() => setDialog(null)}
          onOpen={(item) => {
            setDialog(null);
            handleSelect(item);
          }}
        />
      )}
      {dialog?.kind === "entries" && (
        <SummaryEntriesDialog
          accounts={accounts}
          model={model}
          node={dialog.node}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

export const Route = createFileRoute("/_private/summary/")({
  component: SummaryPage,
  loaderDeps: ({ search }) => ({ month: search.month }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.query(summaryTransactionsQueryOptions(deps.month)),
      context.queryClient.query(categoriesQueryOptions()),
      context.queryClient.query(accountsQueryOptions()),
    ]),
  search: {
    middlewares: [stripSearchParams(summaryStripDefaults)],
  },
  validateSearch: summarySearchSchema,
});
