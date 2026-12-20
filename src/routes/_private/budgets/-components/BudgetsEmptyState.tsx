import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { WalletIcon } from "@phosphor-icons/react/dist/csr/Wallet";

import { Button } from "../../../../components/Button";
import { IconSlot } from "../../../../components/IconSlot";

export function BudgetsEmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="grid justify-items-center gap-4 px-4 py-10 text-center">
      <div className="grid size-12 place-items-center rounded-control bg-surface-muted text-xl text-muted">
        <IconSlot>
          <WalletIcon aria-hidden="true" />
        </IconSlot>
      </div>
      <div className="grid gap-2">
        <h3 className="m-0 text-title text-foreground">Nenhum orçamento cadastrado</h3>
        <p className="m-0 max-w-measure-lead text-body text-muted">
          Defina quanto pretende gastar com um objetivo, como jantares fora, e acompanhe o consumo a
          cada período.
        </p>
      </div>
      <Button leadingIcon={<PlusIcon aria-hidden="true" />} onPress={onCreate}>
        Criar orçamento
      </Button>
    </div>
  );
}
