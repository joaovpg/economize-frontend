import {
  type ConsultaTransacaoItem,
  type ConsultaTransacoesResponse,
} from "../../../../services/transactions/contracts";

type SaldosAbertura = ConsultaTransacoesResponse["saldosAberturaPorConta"];

// Arredonda para centavos: a soma de decimais deixa resíduos e pode resultar em "-0".
function toMoney(value: number) {
  return Math.round(value * 100) / 100 || 0;
}

function sumItems(items: readonly ConsultaTransacaoItem[]) {
  return items.reduce((total, item) => total + item.valor, 0);
}

function sumOpeningBalances(saldos: SaldosAbertura) {
  return saldos.reduce((total, saldo) => total + saldo.saldoAbertura, 0);
}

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

// No mês atual, o saldo vai até hoje, qualquer que seja a situação; nos demais, até o fim do mês.
function getItemsUntilBalanceDate(
  items: readonly ConsultaTransacaoItem[],
  isCurrentMonth: boolean,
  today: string,
) {
  return isCurrentMonth ? items.filter((item) => item.dataFinanceira <= today) : items;
}

type TransactionSummaryInput = {
  /** Contas do filtro; vazio significa todas. */
  accountIds: readonly string[];
  /** Contas marcadas como cartão; vazio não separa o saldo. */
  cardAccountIds: readonly string[];
  data: ConsultaTransacoesResponse;
  /** Falso quando o cálculo parte de zero: o saldo de abertura das contas de cartão não entra. */
  includeOpening: boolean;
  /** Itens visíveis, já filtrados. */
  items: readonly ConsultaTransacaoItem[];
  openingBalance: number;
  today: string;
};

export function getTransactionSummary({
  accountIds,
  cardAccountIds,
  data,
  includeOpening,
  items,
  openingBalance,
  today,
}: TransactionSummaryInput) {
  const isCurrentMonth = today.slice(0, 7) === data.fim;
  const balanceItems = getItemsUntilBalanceDate(items, isCurrentMonth, today);
  const movements = items.filter(isIncomeOrExpenseSummaryItem);
  const balance = toMoney(openingBalance + sumItems(balanceItems));

  // Cartões do filtro: a separação vale só para as contas que estão na tela.
  const visibleCardIds = cardAccountIds.filter(
    (contaId) => accountIds.length === 0 || accountIds.includes(contaId),
  );
  const cards = toMoney(
    (includeOpening
      ? sumOpeningBalances(
          data.saldosAberturaPorConta.filter(({ contaId }) => visibleCardIds.includes(contaId)),
        )
      : 0) + sumItems(balanceItems.filter((item) => visibleCardIds.includes(item.contaId))),
  );

  return {
    balance,
    entries: toMoney(sumItems(movements.filter((item) => item.valor > 0))),
    exits: toMoney(-sumItems(movements.filter((item) => item.valor < 0))),
    isCurrentMonth,
    openingBalance: toMoney(openingBalance),
    projectedBalance: toMoney(openingBalance + sumItems(items)),
    // O banco é o que resta do total: as duas partes sempre somam o saldo em destaque.
    split: visibleCardIds.length > 0 ? { bank: toMoney(balance - cards), cards } : null,
  };
}

/** Saldo de cada conta na data do destaque, sem os filtros da tela. */
export function getAccountBalances(data: ConsultaTransacoesResponse, today: string) {
  const items = getItemsUntilBalanceDate(data.itens, today.slice(0, 7) === data.fim, today);

  return new Map(
    data.saldosAberturaPorConta.map(({ contaId, saldoAbertura }) => [
      contaId,
      toMoney(saldoAbertura + sumItems(items.filter((item) => item.contaId === contaId))),
    ]),
  );
}
