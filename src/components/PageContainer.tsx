import { type ComponentProps } from "react";

import { twMerge } from "../utils/tailwind";

export type PageContainerProps = ComponentProps<"section">;

/**
 * Moldura das telas privadas: centraliza o conteúdo até `max-w-7xl`, aplica o padding lateral e
 * superior/inferior e o ritmo vertical entre os blocos diretos. O `<main>` já vem do layout
 * privado, então a moldura usa `<section>`; passe `aria-labelledby` para nomeá-la.
 */
export function PageContainer({ children, className, ...props }: PageContainerProps) {
  return (
    <section
      {...props}
      className={twMerge("min-w-0 px-4 pt-6 pb-8 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10", className)}
    >
      <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6 lg:gap-8">
        {children}
      </div>
    </section>
  );
}
