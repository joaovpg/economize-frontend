import { queryOptions } from "@tanstack/react-query";

import { getOrcamentoPeriodos, getOrcamentos } from "./api";

export const budgetsQueryKey = ["budgets"] as const;

// O consumo depende das transações, que não invalidam esta chave. Por isso o cache expira em
// 30 segundos, como o de transações: após uma alteração de transação, a lista é refeita quando o
// cache vence e a consulta roda de novo (montagem ou foco da janela).
const budgetStaleTime = 30_000;

type BudgetsQueryInput = {
  mes: string;
};

export const budgetsQueryOptions = ({ mes }: BudgetsQueryInput) =>
  queryOptions({
    queryFn: ({ signal }) => getOrcamentos({ mes, signal }),
    queryKey: [...budgetsQueryKey, "list", { mes }] as const,
    staleTime: budgetStaleTime,
  });

type BudgetPeriodsQueryInput = {
  ate: string;
  orcamentoId: string;
  quantidade: number;
};

export const budgetPeriodsQueryOptions = ({
  ate,
  orcamentoId,
  quantidade,
}: BudgetPeriodsQueryInput) =>
  queryOptions({
    queryFn: ({ signal }) => getOrcamentoPeriodos(orcamentoId, { ate, quantidade, signal }),
    queryKey: [...budgetsQueryKey, "periods", orcamentoId, { ate, quantidade }] as const,
    staleTime: budgetStaleTime,
  });
