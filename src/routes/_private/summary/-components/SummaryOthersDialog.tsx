import {
  Modal,
  ModalBody,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from "../../../../components/Modal";
import { formatCurrency } from "../../../../lib/formatters";

import type { PaintedNode } from "./summary-view";

/** Lista do que está dentro de "Outras (n)". Cada item abre como qualquer outro nó. */
export function SummaryOthersDialog({
  node,
  onClose,
  onOpen,
}: {
  node: PaintedNode;
  onClose: () => void;
  onOpen: (node: PaintedNode) => void;
}) {
  const items = [...node.items].toSorted((a, b) => b.value - a.value);

  return (
    <Modal
      aria-describedby="summary-others-description"
      isOpen
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="md"
    >
      <ModalHeader>
        <ModalTitle>{node.name}</ModalTitle>
        <ModalDescription id="summary-others-description">
          Categorias menores que 2% do total, somadas: {formatCurrency(node.value)}. Escolha uma
          para abrir.
        </ModalDescription>
      </ModalHeader>
      <ModalBody>
        <ul className="m-0 grid list-none gap-2 p-0">
          {items.map((item) => (
            <li key={item.id}>
              <button
                className="grid w-full min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-control border border-border bg-surface px-3 py-2 text-left hover:border-border-strong focus-visible:outline-2 focus-visible:outline-brand max-md:min-h-touch"
                onClick={() => onOpen(item)}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className="size-3 rounded-full bg-(--cor)"
                  style={{ "--cor": item.color }}
                />
                <span className="min-w-0 text-body-strong wrap-break-word text-foreground">
                  {item.name}
                  <span className="block text-caption text-muted">
                    {item.isLeaf ? "Mostra os lançamentos" : "Abre o próximo nível"}
                  </span>
                </span>
                <span className="text-body-strong text-foreground tabular-nums">
                  {formatCurrency(item.value)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </ModalBody>
    </Modal>
  );
}
