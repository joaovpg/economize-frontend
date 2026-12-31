import { Fragment } from "react";

import type { SummaryNode } from "./summary-model";

const linkClassName =
  "cursor-pointer rounded-control px-1 text-body-strong text-brand-hover underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand";

/**
 * Trilha "Tudo › Gastos essenciais › Casa". Cada nível anterior é um botão que sobe até ele; o
 * último item é a categoria aberta, marcada como página atual.
 */
export function SummaryTrail({
  path,
  onNavigate,
}: {
  path: readonly SummaryNode[];
  onNavigate: (categoryId: string | null) => void;
}) {
  return (
    <nav aria-label="Caminho da categoria" className="flex min-w-0 flex-wrap items-center gap-1">
      {path.length === 0 ? (
        <span aria-current="page" className="text-body-strong text-foreground">
          Tudo
        </span>
      ) : (
        <button className={linkClassName} onClick={() => onNavigate(null)} type="button">
          Tudo
        </button>
      )}
      {path.map((node, index) => {
        const isCurrent = index === path.length - 1;

        return (
          <Fragment key={node.id}>
            <span aria-hidden="true" className="text-muted">
              ›
            </span>
            {isCurrent ? (
              <span
                aria-current="page"
                className="min-w-0 text-body-strong wrap-break-word text-foreground"
              >
                {node.name}
              </span>
            ) : (
              <button
                className={linkClassName}
                onClick={() => onNavigate(node.categoryId)}
                type="button"
              >
                {node.name}
              </button>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
