import type { UseFormSetError } from "react-hook-form";

import { z } from "zod";

import { isApiError } from "../../../../lib/api-errors";
import { yearMonthSchema } from "../../../../lib/transaction-month";
import { periodicityOptions } from "./budget-format";

import type { OrcamentoRequest, OrcamentoResponse } from "../../../../services/budgets/contracts";

export const customPeriodicityValue = "personalizado";

const periodicityValues = new Set(["1", "2", "3", "6", "12", customPeriodicityValue]);

export const budgetFormSchema = z
  .object({
    categoriaIds: z.array(z.uuid()).min(1, "Selecione ao menos uma categoria."),
    mesInicial: yearMonthSchema,
    // Aceita NaN, que o campo numérico produz enquanto o texto está vazio; a faixa é validada abaixo.
    mesesPersonalizados: z.custom<number>((value) => typeof value === "number"),
    nome: z
      .string()
      .trim()
      .min(1, "Informe o nome do orçamento.")
      .max(120, "Use até 120 caracteres."),
    periodicidade: z
      .string()
      .refine((value) => periodicityValues.has(value), "Escolha uma periodicidade."),
    valorLimite: z
      .string()
      .min(1, "Informe o limite do orçamento.")
      .refine((value) => Number(value) > 0, "Informe um limite maior que zero."),
  })
  .superRefine((data, context) => {
    if (data.periodicidade !== customPeriodicityValue) {
      return;
    }

    const months = data.mesesPersonalizados;

    if (!Number.isInteger(months) || months < 1 || months > 12) {
      context.addIssue({
        code: "custom",
        message: "Informe de 1 a 12 meses.",
        path: ["mesesPersonalizados"],
      });
    }
  });

export type BudgetFormData = z.infer<typeof budgetFormSchema>;

export function getBudgetFormDefaults(
  budget: OrcamentoResponse | null,
  currentMonth: string,
): BudgetFormData {
  if (!budget) {
    return {
      categoriaIds: [],
      mesInicial: currentMonth,
      mesesPersonalizados: 4,
      nome: "",
      periodicidade: "1",
      valorLimite: "",
    };
  }

  const isPreset = periodicityOptions.some((option) => option.value === budget.mesesPorPeriodo);

  return {
    categoriaIds: budget.categorias.map((category) => category.id),
    mesInicial: budget.mesInicial,
    mesesPersonalizados: budget.mesesPorPeriodo,
    nome: budget.nome,
    periodicidade: isPreset ? String(budget.mesesPorPeriodo) : customPeriodicityValue,
    // O campo de valor trabalha com duas casas; a API aceita quatro, mas o formulário não as exibe.
    valorLimite: budget.valorLimite.toFixed(2),
  };
}

export function toOrcamentoRequest(data: BudgetFormData): OrcamentoRequest {
  return {
    categoriaIds: data.categoriaIds,
    mesesPorPeriodo:
      data.periodicidade === customPeriodicityValue
        ? data.mesesPersonalizados
        : Number(data.periodicidade),
    mesInicial: data.mesInicial,
    nome: data.nome,
    valorLimite: Number(data.valorLimite),
  };
}

const formFieldByApiField = new Map<string, keyof BudgetFormData>([
  ["categoriaIds", "categoriaIds"],
  ["mesesPorPeriodo", "mesesPersonalizados"],
  ["nome", "nome"],
  ["valorLimite", "valorLimite"],
]);

/** Converte o campo retornado pela API ("categoriaIds[0]" ou "/nome") no campo do formulário. */
function getBudgetFormField(apiField: string) {
  const [path = ""] = apiField.split("[");
  const name = path.split(/[#/]/).pop() ?? "";

  return formFieldByApiField.get(name);
}

/**
 * Aplica os erros de campo do Problem Details ao formulário. Retorna a mensagem geral para o topo
 * do modal quando não há campo correspondente ou quando a API envia um detalhe.
 */
export function applyBudgetFormApiError(
  error: unknown,
  setError: UseFormSetError<BudgetFormData>,
  fallback: string,
): string | null {
  if (!isApiError(error)) {
    return fallback;
  }

  let hasFieldError = false;

  for (const [apiField, messages] of Object.entries(error.fieldErrors)) {
    const field = getBudgetFormField(apiField);
    const message = messages[0];

    if (field && message) {
      setError(field, { message, type: "server" });
      hasFieldError = true;
    }
  }

  if (hasFieldError && !error.problem?.detail) {
    return null;
  }

  return error.problem?.detail ?? error.message ?? fallback;
}
