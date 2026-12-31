import type { ReactNode } from "react";

import { Card, CardBody, CardHeader } from "../../../../components/Card";
import { cn } from "../../../../utils/tailwind";

/**
 * Cartão de seção do Resumo. Em linha no desktop, o corpo ocupa a altura que a linha dá ao cartão,
 * então o gráfico e a legenda não deixam áreas vazias ao lado do cartão vizinho.
 */
export function SummaryCard({
  action,
  children,
  className,
  description,
  id,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  description?: string;
  id: string;
  title: string;
}) {
  return (
    <Card
      as="section"
      aria-labelledby={id}
      className={cn("grid-rows-[auto_minmax(0,1fr)] content-normal", className)}
    >
      <CardHeader>
        <div className="min-w-0">
          <h2 className="m-0 text-title text-foreground" id={id}>
            {title}
          </h2>
          {description && <p className="m-0 mt-1 text-caption text-muted">{description}</p>}
        </div>
        {action}
      </CardHeader>
      <CardBody className="min-h-0">{children}</CardBody>
    </Card>
  );
}
