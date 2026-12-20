import { z } from "zod";

import { api, parseApiResponse, type ApiRequestOptions } from "../../lib/api";
import {
  getOrcamentoPeriodosQuerySchema,
  getOrcamentosQuerySchema,
  orcamentoRequestSchema,
  orcamentoResponseSchema,
  orcamentosResponseSchema,
  periodosOrcamentoResponseSchema,
  type GetOrcamentoPeriodosOptions,
  type GetOrcamentosOptions,
  type OrcamentoRequest,
} from "./contracts";

const orcamentoIdSchema = z.uuid();

export async function getOrcamentos(options: GetOrcamentosOptions = {}) {
  const query = getOrcamentosQuerySchema.parse({ mes: options.mes });
  const searchParams = new URLSearchParams();

  if (query.mes) {
    searchParams.set("mes", query.mes);
  }

  return parseApiResponse(
    api.get("orcamentos", { searchParams, signal: options.signal }),
    orcamentosResponseSchema,
  );
}

export async function getOrcamento(orcamentoId: string, options: ApiRequestOptions = {}) {
  const id = orcamentoIdSchema.parse(orcamentoId);

  return parseApiResponse(
    api.get(`orcamentos/${id}`, { signal: options.signal }),
    orcamentoResponseSchema,
  );
}

export async function postOrcamento(input: OrcamentoRequest, options: ApiRequestOptions = {}) {
  const request = orcamentoRequestSchema.parse(input);

  return parseApiResponse(
    api.post("orcamentos", { json: request, signal: options.signal }),
    orcamentoResponseSchema,
  );
}

export async function putOrcamento(
  orcamentoId: string,
  input: OrcamentoRequest,
  options: ApiRequestOptions = {},
) {
  const id = orcamentoIdSchema.parse(orcamentoId);
  const request = orcamentoRequestSchema.parse(input);

  return parseApiResponse(
    api.put(`orcamentos/${id}`, { json: request, signal: options.signal }),
    orcamentoResponseSchema,
  );
}

export async function deleteOrcamento(orcamentoId: string, options: ApiRequestOptions = {}) {
  const id = orcamentoIdSchema.parse(orcamentoId);

  await api.delete(`orcamentos/${id}`, { signal: options.signal });
}

export async function getOrcamentoPeriodos(
  orcamentoId: string,
  options: GetOrcamentoPeriodosOptions = {},
) {
  const id = orcamentoIdSchema.parse(orcamentoId);
  const query = getOrcamentoPeriodosQuerySchema.parse({
    ate: options.ate,
    quantidade: options.quantidade,
  });
  const searchParams = new URLSearchParams();

  if (query.ate) {
    searchParams.set("ate", query.ate);
  }

  if (query.quantidade !== undefined) {
    searchParams.set("quantidade", String(query.quantidade));
  }

  return parseApiResponse(
    api.get(`orcamentos/${id}/periodos`, { searchParams, signal: options.signal }),
    periodosOrcamentoResponseSchema,
  );
}
