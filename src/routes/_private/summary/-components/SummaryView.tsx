import { Button } from "../../../../components/Button";
import { InlineMessage } from "../../../../components/InlineMessage";
import { PageContainer } from "../../../../components/PageContainer";
import { PageHeading } from "../../../../components/PageHeading";
import { getMonthLabel, type TransactionMonth } from "../../../../lib/transaction-month";
import { type ContaResponse } from "../../../../services/accounts/contracts";
import { SummaryCard } from "./SummaryCard";
import { SummaryDonut } from "./SummaryDonut";
import { SummaryEmptyMonth } from "./SummaryEmptyMonth";
import { SummaryEvolution } from "./SummaryEvolution";
import { SummaryFilters } from "./SummaryFilters";
import { SummaryIndicators } from "./SummaryIndicators";
import { SummaryRanking } from "./SummaryRanking";
import { SummarySankeyCard } from "./SummarySankeyCard";
import { SummaryTrail } from "./SummaryTrail";

import type { MonthModel } from "./summary-model";
import type { PaintedNode, SummaryView as SummaryViewModel } from "./summary-view";

export type SummaryViewProps = {
  accounts: readonly ContaResponse[];
  accountIds: readonly string[];
  model: MonthModel;
  month: string;
  onAccountsChange: (accountIds: string[]) => void;
  onMonthChange: (month: TransactionMonth) => void;
  onNavigate: (categoryId: string | null) => void;
  onRealizedChange: (realized: boolean) => void;
  onSelect: (node: PaintedNode) => void;
  realized: boolean;
  view: SummaryViewModel;
};

/**
 * Tela do Resumo. Ordem no desktop: indicadores, trilha, Sankey com rosca e, abaixo, evolução com
 * ranking. No celular, os cartões empilham na mesma ordem.
 */
export function SummaryView({
  accountIds,
  accounts,
  model,
  month,
  onAccountsChange,
  onMonthChange,
  onNavigate,
  onRealizedChange,
  onSelect,
  realized,
  view,
}: SummaryViewProps) {
  const monthLabel = getMonthLabel(month);
  const opened = view.opened;

  return (
    <PageContainer aria-labelledby="summary-title">
      <header className="flex flex-col gap-4">
        <PageHeading
          description={`De onde veio e para onde foi o dinheiro em ${monthLabel}.`}
          id="summary-title"
          title="Resumo"
        />
        <SummaryFilters
          accountIds={accountIds}
          accounts={accounts}
          month={month}
          onAccountsChange={onAccountsChange}
          onMonthChange={onMonthChange}
          onRealizedChange={onRealizedChange}
          realized={realized}
        />
      </header>

      {model.empty ? (
        <SummaryEmptyMonth month={month} />
      ) : (
        <>
          {view.missingCategory && (
            <InlineMessage tone="warning">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span>
                  Não há movimentação nesta categoria em {monthLabel} com os filtros atuais.
                </span>
                <Button onPress={() => onNavigate(null)} size="sm" variant="secondary">
                  Ver tudo
                </Button>
              </span>
            </InlineMessage>
          )}

          <SummaryIndicators totals={model.totals} />

          <SummaryTrail onNavigate={onNavigate} path={view.trail} />

          <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            <SummarySankeyCard
              onSelect={onSelect}
              opened={opened}
              overview={view.overview}
              totals={model.totals}
            />

            <SummaryCard
              className="min-w-0 lg:col-span-5"
              description={
                opened
                  ? `Quanto cada subcategoria pesa em ${opened.name}.`
                  : "Quanto cada categoria pesa nas saídas do mês."
              }
              id="summary-donut-title"
              title={opened ? `Dentro de ${opened.name}` : "Categorias principais"}
            >
              {view.breakdown.items.length === 0 ? (
                <p className="m-0 text-body text-muted">
                  Nenhuma {opened?.side === "entrada" ? "entrada" : "saída"} neste nível do mês.
                </p>
              ) : (
                <SummaryDonut
                  ariaLabel="Categorias deste nível do mês"
                  items={view.breakdown.items}
                  onSelect={onSelect}
                  parentId={view.breakdown.parentId}
                  total={view.breakdown.total}
                />
              )}
            </SummaryCard>

            <SummaryCard
              className="min-w-0 lg:col-span-5"
              description="Seis meses, terminando no mês selecionado."
              id="summary-evolution-title"
              title={opened ? `${opened.name} por mês` : "Entradas e saídas por mês"}
            >
              <SummaryEvolution
                ariaLabel={
                  opened
                    ? `${opened.name} nos últimos seis meses`
                    : "Entradas e saídas nos últimos seis meses"
                }
                model={model}
                opened={opened}
              />
            </SummaryCard>

            <SummaryCard
              className="min-w-0 lg:col-span-7"
              description="Ordenado pelo valor do mês, com a comparação com a média dos 5 meses anteriores."
              id="summary-ranking-title"
              title="Ranking"
            >
              <SummaryRanking
                items={view.breakdown.items}
                model={model}
                onSelect={onSelect}
                total={view.breakdown.total}
              />
            </SummaryCard>
          </div>
        </>
      )}
    </PageContainer>
  );
}
