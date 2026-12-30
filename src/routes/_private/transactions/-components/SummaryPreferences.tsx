import { type RefObject, useSyncExternalStore } from "react";
import { Dialog, Heading, Popover, type PressEvent } from "react-aria-components";

import { Button } from "../../../../components/Button";
import { Checkbox } from "../../../../components/fields/Checkbox";
import { Switch } from "../../../../components/fields/Switch";
import { InlineMessage } from "../../../../components/InlineMessage";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "../../../../components/Modal";
import { formatBalance } from "../../../../lib/formatters";
import { type ContaResponse } from "../../../../services/accounts/contracts";
import {
  type SummaryMetricId,
  useSummaryPreferencesStore,
} from "../../../../stores/summary-preferences";
import { summaryPopoverQuery } from "./summary-layout";

function subscribeToPopover(onChange: () => void) {
  const query = window.matchMedia(summaryPopoverQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useIsMobile() {
  return useSyncExternalStore(
    subscribeToPopover,
    () => !window.matchMedia(summaryPopoverQuery).matches,
  );
}

type SummaryPreferencesFieldsProps = {
  /** Saldo de cada conta, sem os filtros da tela. */
  accountBalances: ReadonlyMap<string, number>;
  accounts: readonly ContaResponse[];
  metrics: readonly {
    id: SummaryMetricId;
    isAvailable: boolean;
    optionLabel: string;
    value: string;
  }[];
};

function SummaryPreferencesFields({
  accountBalances,
  accounts,
  metrics,
}: Readonly<SummaryPreferencesFieldsProps>) {
  const {
    cardAccountIds,
    hasSaveError,
    hiddenMetrics,
    setSplitCards,
    splitCards,
    toggleCardAccount,
    toggleMetric,
  } = useSummaryPreferencesStore();
  const hasCards = accounts.some((account) => cardAccountIds.includes(account.id));
  const sortedAccounts = [
    ...accounts.filter((account) => account.ativo),
    ...accounts.filter((account) => !account.ativo),
  ];

  return (
    <>
      {hasSaveError && (
        <InlineMessage tone="danger">
          Não foi possível salvar neste navegador. O resumo voltou à última configuração salva.
        </InlineMessage>
      )}
      <section className="relative">
        <h3 className="m-0 mb-2 text-body-strong" id="summary-metrics-title">
          Mostrar no resumo
        </h3>
        <fieldset
          aria-labelledby="summary-metrics-title"
          className="m-0 grid min-w-0 border-0 p-0 md:grid-cols-2 md:gap-x-4"
        >
          {metrics.map((metric) => (
            <Checkbox
              className="min-h-8 w-full"
              isSelected={!hiddenMetrics.includes(metric.id)}
              key={metric.id}
              labelClassName="flex flex-1 justify-between"
              onChange={() => toggleMetric(metric.id)}
            >
              <span className="text-body text-foreground">{metric.optionLabel}</span>
              {/* No celular o modal cobre o card; o valor aparece aqui. */}
              {metric.isAvailable && (
                <span className="ml-4 text-body whitespace-nowrap text-muted tabular-nums md:hidden">
                  {metric.value}
                </span>
              )}
            </Checkbox>
          ))}
        </fieldset>
      </section>
      <section className="relative border-t border-border pt-4">
        <div className="flex items-center justify-between gap-4">
          <div className="grid gap-1">
            <h3 className="m-0 text-body-strong">Separar cartões do saldo</h3>
            <p className="m-0 text-caption text-muted">Mostra à parte o que está nos cartões.</p>
          </div>
          <Switch
            aria-label="Separar cartões do saldo"
            isSelected={splitCards}
            onChange={setSplitCards}
          />
        </div>
        {splitCards && (
          <div className="mt-4 grid gap-2">
            <div className="flex items-baseline justify-between gap-4 text-caption text-muted">
              <span id="summary-cards-title">Quais contas são cartões?</span>
              {!hasCards && <span className="text-warning">Escolha pelo menos uma</span>}
            </div>
            <fieldset aria-labelledby="summary-cards-title" className="m-0 min-w-0 border-0 p-0">
              {sortedAccounts.map((account) => (
                <Checkbox
                  className="min-h-8 w-full"
                  isSelected={cardAccountIds.includes(account.id)}
                  key={account.id}
                  labelClassName="flex flex-1 justify-between"
                  onChange={() => toggleCardAccount(account.id)}
                >
                  <span className="truncate text-body text-foreground">
                    {account.nome}
                    {!account.ativo && " (inativa)"}
                  </span>
                  <span className="ml-4 text-body whitespace-nowrap text-muted tabular-nums">
                    {formatBalance(accountBalances.get(account.id) ?? 0)}
                  </span>
                </Checkbox>
              ))}
            </fieldset>
          </div>
        )}
      </section>
    </>
  );
}

type SummaryPreferencesProps = SummaryPreferencesFieldsProps & {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  triggerRef: RefObject<HTMLElement | null>;
};

/**
 * Configuração do resumo do mês: modal no celular, como os filtros, e popover abaixo do card a
 * partir de `md`. Cada mudança é salva na hora.
 */
export function SummaryPreferences({
  isOpen,
  onOpenChange,
  triggerRef,
  ...fieldsProps
}: Readonly<SummaryPreferencesProps>) {
  const isMobile = useIsMobile();
  const isDefault = useSummaryPreferencesStore(
    (state) => !state.splitCards && state.hiddenMetrics.length === 0,
  );
  const restoreDefaults = useSummaryPreferencesStore((state) => state.restoreDefaults);

  const handleRestore = (event: PressEvent) => {
    // O botão some ou fica desabilitado em seguida; o foco permanece no diálogo para o Esc fechar.
    event.target.closest<HTMLElement>("[role=dialog]")?.focus();
    restoreDefaults();
  };

  if (isMobile) {
    return (
      <Modal isDismissable isOpen={isOpen} onOpenChange={onOpenChange} size="md">
        <ModalHeader closeLabel="Fechar configuração do resumo">
          <ModalTitle>Configurar resumo</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <SummaryPreferencesFields {...fieldsProps} />
        </ModalBody>
        <ModalFooter>
          <Button isDisabled={isDefault} onPress={handleRestore} variant="secondary">
            Restaurar padrão
          </Button>
          <Button onPress={() => onOpenChange(false)}>Concluir</Button>
        </ModalFooter>
      </Modal>
    );
  }

  return (
    <Popover
      className="z-10 flex w-auth-card flex-col overflow-hidden rounded-surface border border-border bg-surface text-foreground shadow-popover outline-none"
      containerPadding={8}
      isOpen={isOpen}
      offset={8}
      onOpenChange={onOpenChange}
      placement="bottom end"
      shouldFlip={false}
      triggerRef={triggerRef}
    >
      <Dialog className="flex min-h-0 flex-1 flex-col outline-none">
        <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border px-4">
          <Heading className="m-0 text-body-strong" slot="title">
            Configurar resumo
          </Heading>
          {!isDefault && (
            <Button className="-mr-4" onPress={handleRestore} variant="ghost">
              Restaurar padrão
            </Button>
          )}
        </div>
        <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto overscroll-contain p-4">
          <SummaryPreferencesFields {...fieldsProps} />
        </div>
      </Dialog>
    </Popover>
  );
}
