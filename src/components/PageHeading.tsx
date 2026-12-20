import { type ReactNode } from "react";

import { twMerge } from "../utils/tailwind";

export type PageHeadingProps = {
  /** Classes adicionais aplicadas ao agrupamento da hierarquia. */
  className?: string;
  /** Descrição curta da tela. */
  description: ReactNode;
  /** Identificador associado ao `aria-labelledby` da seção da página. */
  id: string;
  /** Título principal da tela. */
  title: ReactNode;
};

/** Hierarquia editorial compartilhada pelas telas principais do Economize. */
export function PageHeading({ className, description, id, title }: PageHeadingProps) {
  return (
    <div className={twMerge("flex min-w-0 flex-col gap-2", className)}>
      <h1 className="m-0 text-title-page" id={id}>
        {title}
      </h1>
      <p className="m-0 max-w-md text-body text-muted">{description}</p>
    </div>
  );
}
