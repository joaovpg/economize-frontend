import { create } from "zustand";

import { getCurrentYearMonth, type YearMonth } from "../lib/transaction-month";

type SelectedMonthStore = {
  /** Último mês escolhido em Transações, Orçamentos ou Resumo (yyyy-MM). */
  month: YearMonth;
  setMonth: (month: YearMonth) => void;
  /** Volta ao mês atual; usado ao sair da conta. */
  reset: () => void;
};

/**
 * Mês compartilhado pelas telas privadas. Só o mês é compartilhado: contas, categorias e demais
 * filtros continuam na URL de cada tela. Fica só em memória, então ao reabrir o app o mês volta ao
 * atual. A URL de cada tela continua sendo a fonte de verdade; esta store só alimenta os links.
 */
export const useSelectedMonthStore = create<SelectedMonthStore>()((set) => ({
  month: getCurrentYearMonth(),
  reset: () => set({ month: getCurrentYearMonth() }),
  setMonth: (month) => set({ month }),
}));
