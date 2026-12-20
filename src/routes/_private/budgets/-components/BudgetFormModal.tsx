import { useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "../../../../components/Button";
import { CurrencyField } from "../../../../components/fields/CurrencyField";
import { NumberField } from "../../../../components/fields/NumberField";
import { Select, SelectItem } from "../../../../components/fields/Select";
import { TextField } from "../../../../components/fields/TextField";
import { InlineMessage } from "../../../../components/InlineMessage";
import {
  Modal,
  ModalBody,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "../../../../components/Modal";
import { MonthYearFilter } from "../../../../components/MonthYearFilter";
import {
  getCurrentTransactionMonth,
  parseTransactionMonth,
  toYearMonth,
} from "../../../../lib/transaction-month";
import { postOrcamento, putOrcamento } from "../../../../services/budgets/api";
import { budgetsQueryKey } from "../../../../services/budgets/queries";
import {
  applyBudgetFormApiError,
  budgetFormSchema,
  customPeriodicityValue,
  getBudgetFormDefaults,
  toOrcamentoRequest,
  type BudgetFormData,
} from "./budget-form";
import { periodicityOptions } from "./budget-format";
import { BudgetCategoryPicker } from "./BudgetCategoryPicker";

import type { OrcamentoRequest, OrcamentoResponse } from "../../../../services/budgets/contracts";
import type { CategoriaResponse } from "../../../../services/categories/contracts";

type BudgetFormModalProps = {
  budget: OrcamentoResponse | null;
  categories: readonly CategoriaResponse[];
  onClose: () => void;
  onSaved: (message: string) => void;
};

export function BudgetFormModal({ budget, categories, onClose, onSaved }: BudgetFormModalProps) {
  const isEditing = budget !== null;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const saveMutation = useMutation({
    mutationFn: (input: OrcamentoRequest) =>
      budget ? putOrcamento(budget.id, input) : postOrcamento(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: budgetsQueryKey }).catch(() => undefined);
    },
  });
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    setError,
  } = useForm<BudgetFormData>({
    defaultValues: getBudgetFormDefaults(budget, toYearMonth(getCurrentTransactionMonth())),
    mode: "onSubmit",
    resolver: zodResolver(budgetFormSchema),
  });
  const periodicity = useWatch({ control, name: "periodicidade" });

  const handleFormSubmit = async (data: BudgetFormData) => {
    setSubmitError(null);

    try {
      await saveMutation.mutateAsync(toOrcamentoRequest(data));
    } catch (error) {
      setSubmitError(
        applyBudgetFormApiError(
          error,
          setError,
          isEditing
            ? "Não foi possível atualizar o orçamento. Tente novamente."
            : "Não foi possível criar o orçamento. Tente novamente.",
        ),
      );
      return;
    }

    onSaved(isEditing ? "Orçamento atualizado com sucesso." : "Orçamento criado com sucesso.");
  };

  return (
    <Modal
      initialFocus={nameInputRef}
      isDismissable={!isSubmitting}
      isKeyboardDismissDisabled={isSubmitting}
      isOpen
      onOpenChange={(open) => {
        if (!open && !isSubmitting) {
          onClose();
        }
      }}
      size="md"
    >
      <ModalHeader showClose={!isSubmitting}>
        <ModalTitle>{isEditing ? "Editar orçamento" : "Novo orçamento"}</ModalTitle>
        <ModalDescription>
          O limite se repete a cada período, a partir do mês inicial.
        </ModalDescription>
      </ModalHeader>
      <form
        className="contents"
        id="budget-form"
        noValidate
        onSubmit={handleSubmit(handleFormSubmit)}
      >
        <ModalBody>
          {submitError && <InlineMessage tone="danger">{submitError}</InlineMessage>}

          <Controller
            control={control}
            name="nome"
            render={({ field }) => (
              <TextField
                errorMessage={errors.nome?.message}
                isDisabled={isSubmitting}
                isRequired
                label="Nome"
                maxLength={120}
                name={field.name}
                onBlur={field.onBlur}
                onChange={field.onChange}
                placeholder="Ex.: Jantares fora"
                ref={(input) => {
                  nameInputRef.current = input;
                  field.ref(input);
                }}
                value={field.value}
              />
            )}
          />

          <Controller
            control={control}
            name="valorLimite"
            render={({ field }) => (
              <CurrencyField
                description="Valor máximo por período, em BRL."
                errorMessage={errors.valorLimite?.message}
                isDisabled={isSubmitting}
                isRequired
                label="Valor limite"
                name={field.name}
                onBlur={field.onBlur}
                onChange={field.onChange}
                ref={field.ref}
                value={field.value}
              />
            )}
          />

          <div className="grid gap-4 md:grid-cols-2">
            <Controller
              control={control}
              name="periodicidade"
              render={({ field }) => (
                <Select
                  errorMessage={errors.periodicidade?.message}
                  isDisabled={isSubmitting}
                  isRequired
                  label="Periodicidade"
                  name={field.name}
                  onBlur={field.onBlur}
                  onChange={(key) => {
                    if (key !== null) {
                      field.onChange(String(key));
                    }
                  }}
                  ref={field.ref}
                  value={field.value}
                >
                  {periodicityOptions.map((option) => (
                    <SelectItem
                      id={String(option.value)}
                      key={option.value}
                      textValue={option.label}
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                  <SelectItem id={customPeriodicityValue} textValue="Personalizado">
                    Personalizado
                  </SelectItem>
                </Select>
              )}
            />
            {periodicity === customPeriodicityValue && (
              <Controller
                control={control}
                name="mesesPersonalizados"
                render={({ field }) => (
                  <NumberField
                    errorMessage={errors.mesesPersonalizados?.message}
                    isDisabled={isSubmitting}
                    isRequired
                    label="Meses por período"
                    maxValue={12}
                    minValue={1}
                    name={field.name}
                    onBlur={field.onBlur}
                    onChange={field.onChange}
                    ref={field.ref}
                    showSteppers
                    value={field.value}
                  />
                )}
              />
            )}
          </div>

          <Controller
            control={control}
            name="mesInicial"
            render={({ field }) => (
              <div className="grid gap-1">
                <span className="text-body-strong text-foreground">Mês inicial</span>
                <MonthYearFilter
                  onChange={(month) => field.onChange(toYearMonth(month))}
                  value={parseTransactionMonth(field.value)}
                />
                <span className="text-caption text-muted">
                  Pode estar no passado ou no futuro. Não há período antes dele.
                </span>
              </div>
            )}
          />

          <Controller
            control={control}
            name="categoriaIds"
            render={({ field }) => (
              <BudgetCategoryPicker
                categories={categories}
                errorMessage={errors.categoriaIds?.message}
                isDisabled={isSubmitting}
                onChange={field.onChange}
                selectedIds={field.value}
              />
            )}
          />
        </ModalBody>
        <ModalFooter>
          <Button
            isDisabled={isSubmitting}
            onPress={onClose}
            size="sm"
            type="button"
            variant="secondary"
          >
            Cancelar
          </Button>
          <Button form="budget-form" isPending={isSubmitting} size="sm" type="submit">
            {isEditing ? "Salvar alterações" : "Criar orçamento"}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
