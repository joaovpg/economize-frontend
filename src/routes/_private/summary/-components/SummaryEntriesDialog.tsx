import { useMemo } from "react";

import {
  Modal,
  ModalBody,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "../../../../components/Modal";
import { formatCurrency, formatSignedCurrency } from "../../../../lib/formatters";
import { getMonthLabel } from "../../../../lib/transaction-month";

import type { ContaResponse } from "../../../../services/accounts/contracts";
import type { LedgerEntry, MonthModel } from "./summary-model";
import type { PaintedNode } from "./summary-view";

function formatDay(date: string) {
  const [, month = "", day = ""] = date.split("-");

  return `${day}/${month}`;
}

/** Lançamentos de um nó no mês. Somente leitura: é o fim do caminho do drill-down. */
export function SummaryEntriesDialog({
  accounts,
  model,
  node,
  onClose,
}: {
  accounts: readonly ContaResponse[];
  model: MonthModel;
  node: PaintedNode;
  onClose: () => void;
}) {
  const entries = useMemo(() => model.entriesOf(node, model.month), [model, node]);
  const total = entries.reduce((sum, entry) => sum + entry.value, 0);
  const accountNames = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.nome])),
    [accounts],
  );
  const sideLabel = node.side === "entrada" ? "Entrada" : "Saída";

  return (
    <Modal
      aria-describedby="summary-entries-description"
      isOpen
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="lg"
    >
      <ModalHeader>
        <ModalTitle>{node.name}</ModalTitle>
        <ModalDescription id="summary-entries-description">
          {sideLabel} · lançamentos de {getMonthLabel(model.month)} (somente leitura)
        </ModalDescription>
      </ModalHeader>
      <ModalBody>
        {entries.length === 0 ? (
          <p className="m-0 text-body text-muted">Nenhum lançamento neste recorte do mês.</p>
        ) : (
          <ul className="m-0 grid list-none gap-2 p-0">
            {entries.map((entry) => (
              <EntryRow
                accountName={accountNames.get(entry.accountId) ?? "Conta"}
                entry={entry}
                key={entry.key}
              />
            ))}
          </ul>
        )}
      </ModalBody>
      <ModalFooter>
        <p className="m-0 flex w-full items-baseline justify-between gap-4 text-body-strong">
          <span>Total</span>
          <span className="tabular-nums">{formatCurrency(total)}</span>
        </p>
      </ModalFooter>
    </Modal>
  );
}

function EntryRow({ accountName, entry }: { accountName: string; entry: LedgerEntry }) {
  const signed = entry.side === "entrada" ? entry.value : -entry.value;

  return (
    <li className="grid min-w-0 gap-x-4 gap-y-1 rounded-control border border-border p-3 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:items-center">
      <span className="text-caption text-muted tabular-nums">{formatDay(entry.date)}</span>
      <span className="min-w-0">
        <span className="block text-body-strong wrap-break-word text-foreground">
          {entry.description}
        </span>
        <span className="block text-caption text-muted">
          {accountName} · {entry.realized ? "Efetivada" : "Planejada"}
        </span>
      </span>
      <span className="text-body-strong text-foreground tabular-nums">
        {formatSignedCurrency(signed)}
      </span>
    </li>
  );
}
