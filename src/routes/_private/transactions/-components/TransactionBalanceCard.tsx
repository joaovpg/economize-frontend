import { useId } from "react";

import { getCurrentTransactionDate } from "../../../../lib/date";
import { formatCurrency, formatSignedCurrency } from "../../../../lib/formatters";
import { getMonthLabel } from "../../../../lib/transaction-filters";
import {
  type ConsultaTransacaoItem,
  type ConsultaTransacoesResponse,
} from "../../../../services/transactions/contracts";
import { cn } from "../../../../utils/tailwind";

type TransactionBalanceCardProps = {
  data: ConsultaTransacoesResponse;
  hasTransactionScope: boolean;
  includePreviousBalance: boolean;
  items: readonly ConsultaTransacaoItem[];
};

type TransactionMetrics = {
  entries: number;
  openingBalance: number;
  projectedBalance: number;
  exits: number;
};

type BalanceMetric = {
  label: string;
  tone: "text-danger" | "text-foreground" | "text-success";
  value: string;
};

function isIncomeOrExpenseSummaryItem(item: ConsultaTransacaoItem) {
  switch (item.origem) {
    case "SALDO_INICIAL_CONTA":
    case "TRANSFERENCIA":
      return false;
    case "TRANSACAO_SIMPLES":
    case "TRANSACAO_RECORRENTE":
    case "PARCELA":
      return true;
    default: {
      const exhaustiveCheck: never = item.origem;
      return exhaustiveCheck;
    }
  }
}

function getTransactionMetrics(
  items: readonly ConsultaTransacaoItem[],
  openingBalance: number,
): TransactionMetrics {
  let entries = 0;
  let exits = 0;
  const movement = items.reduce((total, item) => total + item.valor, 0);

  for (const item of items) {
    if (!isIncomeOrExpenseSummaryItem(item)) {
      continue;
    }

    if (item.valor > 0) {
      entries += item.valor;
    } else if (item.valor < 0) {
      exits += Math.abs(item.valor);
    }
  }

  return {
    entries,
    exits,
    openingBalance,
    projectedBalance: openingBalance + movement,
  };
}

// Saldo de abertura mais os itens com data financeira até hoje, inclusive, qualquer que seja a situação.
function getTodayBalance(
  items: readonly ConsultaTransacaoItem[],
  openingBalance: number,
  today: string,
) {
  return items
    .filter((item) => item.dataFinanceira <= today)
    .reduce((balance, item) => balance + item.valor, openingBalance);
}

function formatDayMonth(date: string) {
  const [, month, day] = date.split("-");
  return `${day}/${month}`;
}

// Entradas e saídas do mês inteiro; zero fica neutro, sem sinal.
function getMovementMetrics({
  entries,
  exits,
}: Pick<TransactionMetrics, "entries" | "exits">): BalanceMetric[] {
  return [
    {
      label: "Entradas do mês",
      tone: entries > 0 ? "text-success" : "text-foreground",
      value: entries > 0 ? formatSignedCurrency(entries) : formatCurrency(0),
    },
    {
      label: "Saídas do mês",
      tone: exits > 0 ? "text-danger" : "text-foreground",
      value: exits > 0 ? formatSignedCurrency(-exits) : formatCurrency(0),
    },
  ];
}

// Classes completas: o Tailwind não enxerga nomes montados em tempo de execução.
function getMetricColumnsClassName(count: number) {
  switch (count) {
    case 2:
      return "sm:grid-cols-2";
    case 3:
      return "sm:grid-cols-3";
    default:
      return "sm:grid-cols-4";
  }
}

export function TransactionBalanceCard({
  data,
  hasTransactionScope,
  includePreviousBalance,
  items,
}: Readonly<TransactionBalanceCardProps>) {
  const headlineId = useId();
  const showOpeningBalance = includePreviousBalance && !hasTransactionScope;
  const openingBalance = showOpeningBalance ? data.saldoAbertura : 0;
  const isScenario = !showOpeningBalance;
  const metrics = getTransactionMetrics(items, openingBalance);
  const today = getCurrentTransactionDate();
  const isCurrentMonth = today.slice(0, 7) === data.fim;

  const headline = isCurrentMonth
    ? {
        balance: getTodayBalance(items, openingBalance, today),
        dateTime: today,
        label: isScenario ? "Acumulado até hoje" : "Saldo de hoje",
        text: formatDayMonth(today),
      }
    : {
        balance: metrics.projectedBalance,
        dateTime: data.fim,
        label: hasTransactionScope ? "Projeção do recorte" : "Saldo projetado",
        text: getMonthLabel(data.fim),
      };

  const openingBalanceMetric: BalanceMetric = {
    label: "Saldo de abertura",
    tone: "text-foreground",
    value: formatCurrency(metrics.openingBalance),
  };
  const projectedBalanceMetric: BalanceMetric = {
    label: "Projetado no fim do mês",
    tone: "text-foreground",
    value: formatCurrency(metrics.projectedBalance),
  };
  const secondaryMetrics = [
    ...(showOpeningBalance ? [openingBalanceMetric] : []),
    ...getMovementMetrics(metrics),
    ...(isCurrentMonth ? [projectedBalanceMetric] : []),
  ];

  return (
    <section
      aria-labelledby={headlineId}
      className="rounded-surface border border-border bg-surface p-4 md:p-6"
    >
      <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-body text-muted" id={headlineId}>
        <span className="text-body-strong text-foreground">{headline.label}</span>
        <time dateTime={headline.dateTime}>{headline.text}</time>
      </p>
      <p className="m-0 mt-2 text-metric">{formatCurrency(headline.balance)}</p>
      {isScenario && (
        <p className="m-0 mt-4 text-caption text-muted">
          Cenário calculado a partir de R$ 0,00 com os movimentos exibidos.
        </p>
      )}
      <dl
        className={cn(
          "m-0 mt-6 grid gap-3 border-t border-border pt-4 sm:gap-4",
          getMetricColumnsClassName(secondaryMetrics.length),
        )}
      >
        {secondaryMetrics.map((metric) => (
          <div className="flex items-baseline justify-between gap-4 sm:block" key={metric.label}>
            <dt className="text-caption text-muted">{metric.label}</dt>
            <dd className={cn("m-0 text-body-strong tabular-nums sm:mt-1", metric.tone)}>
              {metric.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
