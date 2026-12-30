import { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const summaryMetricIds = ["entradas", "saidas", "abertura", "projetado"] as const;

const summaryPreferencesSchema = z.object({
  /** Contas que o usuário marcou como cartão. */
  cardAccountIds: z.array(z.string()),
  hiddenMetrics: z.array(z.enum(summaryMetricIds)),
  splitCards: z.boolean(),
});

export type SummaryMetricId = (typeof summaryMetricIds)[number];
export type SummaryPreferences = z.infer<typeof summaryPreferencesSchema>;

type SummaryPreferencesStore = SummaryPreferences & {
  clearSaveError: () => void;
  hasSaveError: boolean;
  /** Desliga a separação e mostra todos os indicadores; as contas marcadas como cartão continuam. */
  restoreDefaults: () => void;
  setSplitCards: (splitCards: boolean) => void;
  toggleCardAccount: (accountId: string) => void;
  toggleMetric: (metricId: SummaryMetricId) => void;
};

function getPersistedPreferences({
  cardAccountIds,
  hiddenMetrics,
  splitCards,
}: SummaryPreferences): SummaryPreferences {
  return { cardAccountIds, hiddenMetrics, splitCards };
}

function toggle<T>(values: readonly T[], value: T) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

export const useSummaryPreferencesStore = create<SummaryPreferencesStore>()(
  persist(
    (set, get) => {
      // O `persist` altera a memória antes de gravar. Se a gravação falhar, volta ao que está salvo.
      const save = (changes: Partial<SummaryPreferences>) => {
        const saved = getPersistedPreferences(get());

        try {
          set({ ...changes, hasSaveError: false });
        } catch {
          try {
            set({ ...saved, hasSaveError: true });
          } catch {
            // A memória já voltou ao último estado salvo; só a gravação falhou de novo.
          }
        }
      };

      return {
        cardAccountIds: [],
        clearSaveError: () => {
          if (!get().hasSaveError) return;

          try {
            set({ hasSaveError: false });
          } catch {
            // A memória já mudou antes da gravação; se a gravação falhar de novo, o aviso não volta.
          }
        },
        hasSaveError: false,
        hiddenMetrics: [],
        restoreDefaults: () => save({ hiddenMetrics: [], splitCards: false }),
        setSplitCards: (splitCards) => save({ splitCards }),
        splitCards: false,
        toggleCardAccount: (accountId) =>
          save({ cardAccountIds: toggle(get().cardAccountIds, accountId) }),
        toggleMetric: (metricId) => save({ hiddenMetrics: toggle(get().hiddenMetrics, metricId) }),
      };
    },
    {
      merge: (persistedState, currentState) => {
        const parsedState = summaryPreferencesSchema.safeParse(persistedState);

        return parsedState.success ? { ...currentState, ...parsedState.data } : currentState;
      },
      name: "economize-summary-preferences",
      partialize: (state) => getPersistedPreferences(state),
      // Acesso direto a cada operação: com o armazenamento bloqueado, gravar lança e avisamos.
      storage: createJSONStorage(() => ({
        getItem: (name) => localStorage.getItem(name),
        removeItem: (name) => localStorage.removeItem(name),
        setItem: (name, value) => localStorage.setItem(name, value),
      })),
      version: 1,
    },
  ),
);
