import { Card, CardBody } from "../../../../components/Card";
import { getMonthLabel } from "../../../../lib/transaction-month";

export function SummaryEmptyMonth({ month }: { month: string }) {
  return (
    <Card as="section" aria-labelledby="summary-empty-title">
      <CardBody>
        <h2 className="m-0 text-title text-foreground" id="summary-empty-title">
          Nenhuma movimentação neste mês
        </h2>
        <p className="m-0 text-body text-muted">
          Não há entradas nem saídas em {getMonthLabel(month)} com os filtros atuais. Escolha outro
          mês ou ajuste as contas para ver o resumo.
        </p>
      </CardBody>
    </Card>
  );
}
