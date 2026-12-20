import { useRef, useState } from "react";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "../../../../components/Button";
import { InlineMessage } from "../../../../components/InlineMessage";
import {
  Modal,
  ModalBody,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "../../../../components/Modal";
import { isApiError } from "../../../../lib/api-errors";
import { deleteOrcamento } from "../../../../services/budgets/api";
import { budgetsQueryKey } from "../../../../services/budgets/queries";

import type { OrcamentoResponse } from "../../../../services/budgets/contracts";

type BudgetDeleteModalProps = {
  budget: OrcamentoResponse;
  onClose: () => void;
  onDeleted: (message: string) => void;
};

function getErrorMessage(error: unknown) {
  if (isApiError(error)) {
    return error.problem?.detail ?? error.message;
  }

  return "Não foi possível excluir o orçamento. Tente novamente.";
}

export function BudgetDeleteModal({ budget, onClose, onDeleted }: BudgetDeleteModalProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const queryClient = useQueryClient();
  const invalidateBudgets = () => {
    void queryClient.invalidateQueries({ queryKey: budgetsQueryKey }).catch(() => undefined);
  };
  const deleteMutation = useMutation({
    mutationFn: () => deleteOrcamento(budget.id),
    onError: (error) => {
      // Orçamento já removido em outra sessão: a listagem precisa ser atualizada.
      if (isApiError(error) && error.status === 404) {
        invalidateBudgets();
      }
    },
    onSuccess: invalidateBudgets,
  });

  const handleDelete = async () => {
    setErrorMessage(null);

    try {
      await deleteMutation.mutateAsync();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      return;
    }

    onDeleted("Orçamento excluído com sucesso.");
  };

  const isPending = deleteMutation.isPending;

  return (
    <Modal
      initialFocus={cancelButtonRef}
      isDismissable={!isPending}
      isKeyboardDismissDisabled={isPending}
      isOpen
      onOpenChange={(open) => {
        if (!open && !isPending) {
          onClose();
        }
      }}
      role="alertdialog"
      size="sm"
    >
      <ModalHeader showClose={!isPending}>
        <ModalTitle>Excluir orçamento?</ModalTitle>
        <ModalDescription>
          “{budget.nome}” será excluído. Nenhuma transação ou categoria será alterada.
        </ModalDescription>
      </ModalHeader>
      {errorMessage && (
        <ModalBody>
          <InlineMessage tone="danger">{errorMessage}</InlineMessage>
        </ModalBody>
      )}
      <ModalFooter>
        <Button
          isDisabled={isPending}
          onPress={onClose}
          ref={cancelButtonRef}
          size="sm"
          variant="secondary"
        >
          Cancelar
        </Button>
        <Button isPending={isPending} onPress={handleDelete} size="sm" variant="danger">
          Excluir
        </Button>
      </ModalFooter>
    </Modal>
  );
}
