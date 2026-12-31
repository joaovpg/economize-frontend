import { z } from "zod";

import { getCurrentYearMonth, yearMonthSchema } from "../../../../lib/transaction-month";
import { transactionsQueryOptions } from "../../../../services/transactions/queries";
import { monthWindow } from "./summary-model";

export const summarySideSchema = z.enum(["entrada", "saida"]);

/**
 * Filtros do Resumo na URL. Contas e "Só efetivado" são aplicados localmente, então alterá-los não
 * refaz a consulta. Só o mês entra no `loaderDeps`.
 */
export const summarySearchSchema = z.object({
  /** Mês de referência; o Resumo mostra também os cinco meses anteriores. */
  month: yearMonthSchema.catch(getCurrentYearMonth).default(getCurrentYearMonth),
  /** Contas consideradas; lista vazia significa todas. */
  accounts: z.array(z.uuid()).catch([]).default([]),
  /** "Só efetivado". */
  realized: z.boolean().catch(false).default(false),
  /** Categoria aberta. Cada abertura empilha um item de histórico. */
  category: z.uuid().optional().catch(undefined),
  /** Lado da categoria aberta: a mesma categoria pode ter entradas e saídas. */
  side: summarySideSchema.catch("saida").default("saida"),
});

export type SummarySearch = z.infer<typeof summarySearchSchema>;

/** Valores padrão são omitidos da URL, para que ela fique curta. */
export const summaryStripDefaults: Partial<SummarySearch> = {
  accounts: [],
  realized: false,
  side: "saida",
};

/** Transações dos seis meses que terminam no mês. Sem filtro de conta: ele é aplicado localmente. */
export function summaryTransactionsQueryOptions(month: string) {
  return transactionsQueryOptions({
    fim: month,
    inicio: monthWindow(month)[0] ?? month,
  });
}
