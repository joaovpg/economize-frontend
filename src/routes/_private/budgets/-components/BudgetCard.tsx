import { useMemo } from "react";

import { ChartBarIcon } from "@phosphor-icons/react/dist/csr/ChartBar";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { TrashIcon } from "@phosphor-icons/react/dist/csr/Trash";

import { Button } from "../../../../components/Button";
import { Card, CardBody } from "../../../../components/Card";
import { formatCurrency } from "../../../../lib/formatters";
import { cn } from "../../../../utils/tailwind";
import { buildBudgetCategorySummary, type CategoryIndex } from "./budget-categories";
import {
  formatPeriod,
  formatPeriodicity,
  formatMonth,
  getStackedBarSegments,
  hasBudgetStarted,
} from "./budget-format";
import { BudgetCategoryChips } from "./BudgetCategoryChips";

import type { TransactionMonth } from "../../../../lib/transaction-month";
import type {
  OrcamentoResponse,
  PeriodoOrcamentoResponse,
} from "../../../../services/budgets/contracts";

export type BudgetActions = {
  onDelete: (budget: OrcamentoResponse) => void;
  onEdit: (budget: OrcamentoResponse) => void;
  onHistory: (budget: OrcamentoResponse) => void;
};

function StatusBadges({
  budget,
  isExceeded,
  selectedMonth,
}: {
  budget: OrcamentoResponse;
  isExceeded: boolean;
  selectedMonth: TransactionMonth;
}) {
  const hasStarted = hasBudgetStarted(budget.mesInicial, selectedMonth);

  if (hasStarted && !isExceeded) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      {!hasStarted && (
        <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-surface-muted px-2 py-px text-caption whitespace-nowrap text-muted">
          Começa em {formatMonth(budget.mesInicial)}
        </span>
      )}
      {isExceeded && (
        <span className="inline-flex shrink-0 items-center rounded-full border border-danger bg-danger-soft px-2 py-px text-caption whitespace-nowrap text-danger">
          Excedido
        </span>
      )}
    </div>
  );
}

function StackedBar({ period }: { period: PeriodoOrcamentoResponse }) {
  const segments = getStackedBarSegments(period);

  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-2">
        <div aria-hidden="true" className="relative h-2 min-w-0 flex-1">
          <div className="flex size-full gap-px overflow-hidden rounded-full bg-surface-muted">
            {period.realizado > 0 && (
              <div
                className={cn(
                  "h-full w-(--pct) shrink-0",
                  period.excedido ? "bg-danger" : "bg-brand",
                )}
                style={{ "--pct": `${segments.realizadoPct}%` }}
              />
            )}
            {period.planejado > 0 && (
              <div
                className={cn(
                  "h-full w-(--pct) shrink-0 rounded-r-full border",
                  period.excedido ? "border-danger bg-danger-soft" : "border-brand bg-brand-soft",
                )}
                style={{ "--pct": `${segments.planejadoPct}%` }}
              />
            )}
          </div>
          {period.excedido && (
            <div
              className="absolute -inset-y-1 left-(--pct) w-px bg-foreground"
              style={{ "--pct": `${segments.limitPct}%` }}
            />
          )}
        </div>
        <span
          className={cn(
            "text-caption tabular-nums",
            period.excedido ? "text-danger" : "text-muted",
          )}
        >
          {segments.consumedPct}%
        </span>
      </div>
      <dl className="m-0 grid grid-cols-2 gap-2 text-caption">
        <div className="grid gap-px">
          <dt className="flex items-center gap-1 text-muted">
            <span
              className={cn("size-2 rounded-full", period.excedido ? "bg-danger" : "bg-brand")}
            />
            Realizado
          </dt>
          <dd className="m-0 text-foreground tabular-nums">{formatCurrency(period.realizado)}</dd>
        </div>
        <div className="grid gap-px">
          <dt className="flex items-center gap-1 text-muted">
            <span
              className={cn(
                "size-2 rounded-full border",
                period.excedido ? "border-danger bg-danger-soft" : "border-brand bg-brand-soft",
              )}
            />
            Planejado
          </dt>
          <dd className="m-0 text-foreground tabular-nums">{formatCurrency(period.planejado)}</dd>
        </div>
      </dl>
    </div>
  );
}

type BudgetCardProps = {
  actions: BudgetActions;
  budget: OrcamentoResponse;
  categoryIndex: CategoryIndex;
  /** Mês selecionado na tela, usado para saber se o orçamento já começou. */
  selectedMonth: TransactionMonth;
};

export function BudgetCard({ actions, budget, categoryIndex, selectedMonth }: BudgetCardProps) {
  const period = budget.periodoReferencia;
  const categorySummary = useMemo(
    () => buildBudgetCategorySummary(budget, categoryIndex),
    [budget, categoryIndex],
  );

  return (
    <Card as="section" aria-label={budget.nome} className="content-stretch">
      <CardBody className="content-between" spacing="compact">
        <div className="grid min-w-0 grid-cols-1 gap-1">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <h3 className="m-0 truncate text-body-strong text-foreground" title={budget.nome}>
              {budget.nome}
            </h3>
            <StatusBadges
              budget={budget}
              isExceeded={period.excedido}
              selectedMonth={selectedMonth}
            />
          </div>
          <p className="m-0 text-caption text-muted">
            {formatPeriodicity(budget.mesesPorPeriodo)} · {formatPeriod(period)}
          </p>
          <BudgetCategoryChips summary={categorySummary} />
        </div>

        <div className="grid min-w-0">
          <span
            className={cn(
              "text-title tabular-nums",
              period.excedido ? "text-danger" : "text-foreground",
            )}
          >
            {period.excedido ? "− " : ""}
            {formatCurrency(Math.abs(period.disponivel))}
          </span>
          <span className="text-caption text-muted">
            {period.excedido ? "acima" : "disponível"} de {formatCurrency(period.valorLimite)}
          </span>
        </div>

        <StackedBar period={period} />

        <div className="flex items-center justify-between gap-2">
          <Button
            className="max-md:[--button-height:var(--spacing-touch)]"
            leadingIcon={<ChartBarIcon aria-hidden="true" />}
            onPress={() => actions.onHistory(budget)}
            size="sm"
            variant="ghost"
          >
            Histórico
          </Button>
          <div className="flex gap-1">
            <Button
              aria-label={`Editar ${budget.nome}`}
              className="max-md:[--button-height:var(--spacing-touch)]"
              isIconOnly
              onPress={() => actions.onEdit(budget)}
              size="sm"
              variant="ghost"
            >
              <PencilSimpleIcon aria-hidden="true" />
            </Button>
            <Button
              aria-label={`Excluir ${budget.nome}`}
              className="max-md:[--button-height:var(--spacing-touch)]"
              isIconOnly
              onPress={() => actions.onDelete(budget)}
              size="sm"
              variant="ghost"
            >
              <TrashIcon aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
