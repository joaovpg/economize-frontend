import { useState } from "react";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { Button } from "../../../../components/Button";
import { Select, SelectItem } from "../../../../components/fields/Select";
import {
  Modal,
  ModalBody,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from "../../../../components/Modal";
import { MonthYearFilter } from "../../../../components/MonthYearFilter";
import { isApiError } from "../../../../lib/api-errors";
import { formatCurrency } from "../../../../lib/formatters";
import { toYearMonth, type TransactionMonth } from "../../../../lib/transaction-month";
import { budgetPeriodsQueryOptions } from "../../../../services/budgets/queries";
import {
  formatMonth,
  formatPeriodicity,
  historySizeOptions,
  type HistorySize,
} from "./budget-format";
import { BudgetHistoryChart } from "./BudgetHistoryChart";

import type { OrcamentoResponse } from "../../../../services/budgets/contracts";

type BudgetHistoryModalProps = {
  budget: OrcamentoResponse;
  onClose: () => void;
  /** Mês selecionado na tela; é o valor inicial de `ate`. */
  selectedMonth: TransactionMonth;
};

function HistoryControls({
  ate,
  onAteChange,
  onQuantidadeChange,
  quantidade,
}: {
  ate: TransactionMonth;
  onAteChange: (value: TransactionMonth) => void;
  onQuantidadeChange: (value: HistorySize) => void;
  quantidade: HistorySize;
}) {
  return (
    <div className="grid gap-3 sm:flex sm:items-start">
      <div className="grid min-w-0 gap-1 sm:flex-1">
        <span className="text-body-strong text-foreground">Até</span>
        <MonthYearFilter onChange={onAteChange} value={ate} />
      </div>
      <div className="sm:w-month">
        <Select
          label="Períodos"
          onChange={(key) => {
            const next = historySizeOptions.find((option) => String(option) === String(key));

            if (next !== undefined) {
              onQuantidadeChange(next);
            }
          }}
          reserveErrorSpace={false}
          size="sm"
          value={String(quantidade)}
        >
          {historySizeOptions.map((option) => (
            <SelectItem id={String(option)} key={option} textValue={String(option)}>
              {option}
            </SelectItem>
          ))}
        </Select>
      </div>
    </div>
  );
}

/**
 * Histórico de períodos do orçamento. `ate` começa no mês selecionado na tela e `quantidade` começa
 * em 6; ambos ficam no estado local do modal, e não na URL: a consulta usa a definição atual do
 * orçamento para todos os períodos.
 */
export function BudgetHistoryModal({ budget, onClose, selectedMonth }: BudgetHistoryModalProps) {
  const [ate, setAte] = useState<TransactionMonth>(() => selectedMonth);
  const [quantidade, setQuantidade] = useState<HistorySize>(6);
  const periodsQuery = useQuery({
    ...budgetPeriodsQueryOptions({
      ate: toYearMonth(ate),
      orcamentoId: budget.id,
      quantidade,
    }),
    placeholderData: keepPreviousData,
  });

  const renderResult = () => {
    if (periodsQuery.isPending) {
      return (
        <div aria-live="polite" className="flex items-center gap-3 py-6 text-body text-muted">
          <span
            aria-hidden="true"
            className="size-5 animate-spin rounded-full border-2 border-brand border-t-transparent motion-reduce:animate-none"
          />
          Carregando histórico...
        </div>
      );
    }

    if (periodsQuery.isError) {
      const message = isApiError(periodsQuery.error)
        ? (periodsQuery.error.problem?.detail ?? periodsQuery.error.message)
        : "Não foi possível carregar o histórico.";

      return (
        <div className="grid justify-items-start gap-3">
          <p className="m-0 text-body text-danger" role="alert">
            {message}
          </p>
          <Button
            onPress={() => {
              void periodsQuery.refetch();
            }}
            size="sm"
            variant="secondary"
          >
            Tentar novamente
          </Button>
        </div>
      );
    }

    const periods = periodsQuery.data;

    if (periods.length === 0) {
      return (
        <p className="m-0 text-body text-muted">
          Nenhum período até esse mês. O orçamento começa em {formatMonth(budget.mesInicial)}.
        </p>
      );
    }

    const exceededCount = periods.filter((period) => period.excedido).length;

    return (
      <>
        <p className="m-0 text-body text-muted">
          Excedido em {exceededCount} de {periods.length} períodos.
        </p>
        <BudgetHistoryChart periods={periods} valorLimite={budget.valorLimite} />
        <p className="m-0 text-caption text-muted">
          Linha tracejada: limite de {formatCurrency(budget.valorLimite)}. Parte clara: planejado.
          Toque ou passe o cursor em um período para ver os valores.
        </p>
      </>
    );
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && onClose()} size="lg">
      <ModalHeader>
        <ModalTitle>Histórico · {budget.nome}</ModalTitle>
        <ModalDescription>
          {formatPeriodicity(budget.mesesPorPeriodo)} de {formatCurrency(budget.valorLimite)}, desde{" "}
          {formatMonth(budget.mesInicial)}.
        </ModalDescription>
      </ModalHeader>
      <ModalBody>
        <HistoryControls
          ate={ate}
          onAteChange={setAte}
          onQuantidadeChange={setQuantidade}
          quantidade={quantidade}
        />
        {renderResult()}
      </ModalBody>
    </Modal>
  );
}
