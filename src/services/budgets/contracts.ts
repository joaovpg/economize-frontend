import { z } from "zod";

import { yearMonthSchema } from "../../lib/transaction-month";
import { positiveMoneySchema } from "../transactions/shared";

import type { ApiRequestOptions } from "../../lib/api";

export const categoriaOrcamentoResponseSchema = z.looseObject({
  ativo: z.boolean(),
  id: z.uuid(),
  nome: z.string(),
});

// Período (`mesInicial` a `mesFinal`, inclusivos) com o consumo apurado a partir da definição atual.
export const periodoOrcamentoResponseSchema = z.looseObject({
  consumido: z.number(),
  disponivel: z.number(),
  excedido: z.boolean(),
  mesFinal: yearMonthSchema,
  mesInicial: yearMonthSchema,
  planejado: z.number(),
  realizado: z.number(),
  valorLimite: z.number(),
});

export const orcamentoResponseSchema = z.looseObject({
  categorias: z.array(categoriaOrcamentoResponseSchema),
  id: z.uuid(),
  mesesPorPeriodo: z.number().int().min(1).max(12),
  mesInicial: yearMonthSchema,
  nome: z.string(),
  periodoReferencia: periodoOrcamentoResponseSchema,
  valorLimite: z.number(),
});

export const orcamentosResponseSchema = z.array(orcamentoResponseSchema);
export const periodosOrcamentoResponseSchema = z.array(periodoOrcamentoResponseSchema);

// Cadastro e edição enviam a representação completa; a API não expõe versão para concorrência.
export const orcamentoRequestSchema = z.object({
  categoriaIds: z.array(z.uuid()).min(1),
  mesesPorPeriodo: z.number().int().min(1).max(12),
  mesInicial: yearMonthSchema,
  nome: z.string().trim().min(1).max(120).regex(/\S/),
  valorLimite: positiveMoneySchema,
});

export const getOrcamentosQuerySchema = z.object({
  mes: yearMonthSchema.optional(),
});

export const getOrcamentoPeriodosQuerySchema = z.object({
  ate: yearMonthSchema.optional(),
  quantidade: z.number().int().min(1).max(12).optional(),
});

export type CategoriaOrcamentoResponse = z.infer<typeof categoriaOrcamentoResponseSchema>;
export type PeriodoOrcamentoResponse = z.infer<typeof periodoOrcamentoResponseSchema>;
export type OrcamentoResponse = z.infer<typeof orcamentoResponseSchema>;
export type OrcamentoRequest = z.infer<typeof orcamentoRequestSchema>;
export type GetOrcamentosOptions = ApiRequestOptions & {
  /**
   * Mês de referência no formato yyyy-MM, que define o período de cada orçamento. A API usa o mês
   * atual quando omitido.
   */
  mes?: string;
};
export type GetOrcamentoPeriodosOptions = ApiRequestOptions & {
  /** Mês final do histórico no formato yyyy-MM. A API usa o mês atual quando omitido. */
  ate?: string;
  /** Quantidade de períodos, de 1 a 12. A API usa 6 quando omitida. */
  quantidade?: number;
};
