import { useEffect, useId, useRef, useState } from "react";

import { GearSixIcon } from "@phosphor-icons/react/dist/csr/GearSix";

import { Button } from "../../../../components/Button";
import { getCurrentTransactionDate } from "../../../../lib/date";
import { formatBalance, formatCurrency, formatSignedCurrency } from "../../../../lib/formatters";
import { getMonthLabel } from "../../../../lib/transaction-filters";
import { type ContaResponse } from "../../../../services/accounts/contracts";
import {
  type ConsultaTransacaoItem,
  type ConsultaTransacoesResponse,
} from "../../../../services/transactions/contracts";
import {
  type SummaryMetricId,
  useSummaryPreferencesStore,
} from "../../../../stores/summary-preferences";
import { cn } from "../../../../utils/tailwind";
import { summaryPopoverQuery } from "./summary-layout";
import { SummaryPreferences } from "./SummaryPreferences";
import { getAccountBalances, getTransactionSummary } from "./transaction-summary";

type TransactionBalanceCardProps = {
  /** Contas do filtro; vazio significa todas. */
  accountIds: readonly string[];
  accounts: readonly ContaResponse[];
  data: ConsultaTransacoesResponse;
  hasTransactionScope: boolean;
  items: readonly ConsultaTransacaoItem[];
  openingBalance: number;
  showOpeningBalance: boolean;
};

type BalanceMetric = {
  id: SummaryMetricId;
  isAvailable: boolean;
  label: string;
  /** Nome curto usado na configuração. */
  optionLabel: string;
  tone: "text-danger" | "text-foreground" | "text-success";
  value: string;
};

// Altura para a configuração aberta com algumas contas; abaixo disso, a página sobe.
const minimumPopoverSpace = 640;

function formatDayMonth(date: string) {
  const [, month, day] = date.split("-");
  return `${day}/${month}`;
}

function getHeadline(
  {
    data,
    hasTransactionScope,
    showOpeningBalance,
  }: Pick<TransactionBalanceCardProps, "data" | "hasTransactionScope" | "showOpeningBalance">,
  {
    hasSplit,
    isCurrentMonth,
    today,
  }: { hasSplit: boolean; isCurrentMonth: boolean; today: string },
) {
  if (!isCurrentMonth) {
    return {
      dateTime: data.fim,
      label: hasTransactionScope ? "Projeção do recorte" : "Saldo projetado",
      text: getMonthLabel(data.fim),
    };
  }

  const balanceLabel = hasSplit ? "Disponível real" : "Saldo de hoje";
  return {
    dateTime: today,
    label: showOpeningBalance ? balanceLabel : "Acumulado até hoje",
    text: formatDayMonth(today),
  };
}

// Entradas e saídas do mês inteiro; zero fica neutro, sem sinal.
function getMetrics(
  summary: ReturnType<typeof getTransactionSummary>,
  showOpeningBalance: boolean,
): BalanceMetric[] {
  const { entries, exits, isCurrentMonth, openingBalance, projectedBalance } = summary;

  return [
    {
      id: "entradas",
      isAvailable: true,
      label: "Entradas do mês",
      optionLabel: "Entradas",
      tone: entries > 0 ? "text-success" : "text-foreground",
      value: entries > 0 ? formatSignedCurrency(entries) : formatCurrency(0),
    },
    {
      id: "saidas",
      isAvailable: true,
      label: "Saídas do mês",
      optionLabel: "Saídas",
      tone: exits > 0 ? "text-danger" : "text-foreground",
      value: exits > 0 ? formatSignedCurrency(-exits) : formatCurrency(0),
    },
    {
      id: "abertura",
      isAvailable: showOpeningBalance,
      label: "Saldo de abertura",
      optionLabel: "Abertura",
      tone: "text-foreground",
      value: formatBalance(openingBalance),
    },
    {
      id: "projetado",
      // Fora do mês atual, o projetado já é o valor em destaque.
      isAvailable: isCurrentMonth,
      label: "Projetado no fim do mês",
      optionLabel: "Projetado",
      tone: "text-foreground",
      value: formatBalance(projectedBalance),
    },
  ];
}

function MetricItem({
  className,
  label,
  tone,
  value,
}: Pick<BalanceMetric, "label" | "tone" | "value"> & { className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-caption text-muted">{label}</dt>
      <dd className={cn("m-0 mt-1 text-body-strong tabular-nums", tone)}>{value}</dd>
    </div>
  );
}

export function TransactionBalanceCard({
  accountIds,
  accounts,
  data,
  hasTransactionScope,
  items,
  openingBalance,
  showOpeningBalance,
}: Readonly<TransactionBalanceCardProps>) {
  const headlineId = useId();
  const cardRef = useRef<HTMLElement>(null);
  const gearRef = useRef<HTMLButtonElement>(null);
  const wasConfiguringRef = useRef(false);
  const [isConfiguring, setIsConfiguring] = useState(false);
  const cardAccountIds = useSummaryPreferencesStore((state) => state.cardAccountIds);
  const hiddenMetrics = useSummaryPreferencesStore((state) => state.hiddenMetrics);
  const splitCards = useSummaryPreferencesStore((state) => state.splitCards);
  const clearSaveError = useSummaryPreferencesStore((state) => state.clearSaveError);

  // IDs salvos de contas que não existem mais (ou de outra pessoa) não contam como cartão.
  const knownCardIds = cardAccountIds.filter((contaId) =>
    accounts.some((account) => account.id === contaId),
  );

  const today = getCurrentTransactionDate();
  // Sem saldo anterior ou com recorte, o cálculo parte de zero; a separação vale mesmo assim.
  const summary = getTransactionSummary({
    accountIds,
    cardAccountIds: splitCards ? knownCardIds : [],
    data,
    includeOpening: showOpeningBalance,
    items,
    openingBalance,
    today,
  });
  const headline = getHeadline(
    { data, hasTransactionScope, showOpeningBalance },
    { hasSplit: summary.split !== null, isCurrentMonth: summary.isCurrentMonth, today },
  );
  const metrics = getMetrics(summary, showOpeningBalance);
  const visibleMetrics = metrics.filter(
    ({ id, isAvailable }) => isAvailable && !hiddenMetrics.includes(id),
  );
  const hasMetrics = visibleMetrics.length > 0;

  // Ao fechar, o foco volta à engrenagem. Se ainda está no diálogo que fecha (animação de saída)
  // ou perdeu-se no body, a engrenagem assume; outro controle escolhido pela pessoa é mantido.
  useEffect(() => {
    if (wasConfiguringRef.current && !isConfiguring) {
      const active = document.activeElement;
      if (!active || active === document.body || active.closest("[role=dialog]")) {
        gearRef.current?.focus();
      }
    }
    wasConfiguringRef.current = isConfiguring;
  }, [isConfiguring]);

  const openPreferences = () => {
    const card = cardRef.current;
    const isPopover = window.matchMedia(summaryPopoverQuery).matches;

    // O popover abre abaixo do card; sem espaço, a página sobe para ele não cobrir os valores.
    if (
      card &&
      isPopover &&
      window.innerHeight - card.getBoundingClientRect().bottom < minimumPopoverSpace
    ) {
      card.scrollIntoView({ block: "start" });
    }
    clearSaveError();
    setIsConfiguring(true);
  };

  return (
    <>
      <section
        aria-labelledby={headlineId}
        className="relative scroll-mt-20 rounded-surface border border-border bg-surface p-4 md:p-6"
        ref={cardRef}
      >
        <Button
          aria-expanded={isConfiguring}
          aria-haspopup="dialog"
          aria-label="Configurar resumo"
          className="absolute top-3 right-3"
          isIconOnly
          onPress={openPreferences}
          ref={gearRef}
          variant="ghost"
        >
          <GearSixIcon aria-hidden="true" />
        </Button>
        <div className={cn("grid gap-4", hasMetrics && "md:grid-cols-5 md:gap-6")}>
          <div className={cn("grid content-center gap-4", hasMetrics && "md:col-span-2")}>
            <div className={cn("pr-12", hasMetrics && "md:pr-0")}>
              <p
                className="m-0 flex flex-wrap items-baseline gap-x-2 text-body text-muted"
                id={headlineId}
              >
                <span className="text-body-strong text-foreground">{headline.label}</span>
                <time dateTime={headline.dateTime}>{headline.text}</time>
              </p>
              <p className="m-0 mt-2 text-metric">{formatBalance(summary.balance)}</p>
            </div>
            {summary.split && (
              <dl className="m-0 grid grid-cols-2 gap-4">
                <MetricItem
                  label="No banco e carteira"
                  tone="text-foreground"
                  value={formatBalance(summary.split.bank)}
                />
                <MetricItem
                  label="Nos cartões"
                  tone="text-foreground"
                  value={formatBalance(summary.split.cards)}
                />
              </dl>
            )}
          </div>
          {hasMetrics && (
            <dl className="m-0 grid grid-cols-2 content-center gap-4 border-t border-border pt-4 md:col-span-3 md:border-t-0 md:border-l md:pt-0 md:pr-10 md:pl-6">
              {visibleMetrics.map((metric) => (
                <MetricItem
                  // Abertura começa na linha seguinte, mesmo quando só um fluxo aparece.
                  className={metric.id === "abertura" ? "col-start-1" : undefined}
                  key={metric.id}
                  label={metric.label}
                  tone={metric.tone}
                  value={metric.value}
                />
              ))}
            </dl>
          )}
        </div>
        {!showOpeningBalance && (
          <p className="m-0 mt-4 text-caption text-muted">
            Cenário calculado a partir de R$ 0,00 com os movimentos exibidos.
          </p>
        )}
      </section>
      <SummaryPreferences
        accountBalances={getAccountBalances(data, today)}
        accounts={accounts}
        isOpen={isConfiguring}
        metrics={metrics}
        onOpenChange={setIsConfiguring}
        triggerRef={cardRef}
      />
    </>
  );
}
