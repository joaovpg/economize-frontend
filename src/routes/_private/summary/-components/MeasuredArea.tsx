import { useRef, type ReactNode } from "react";

import { cn } from "../../../../utils/tailwind";
import { useElementSize, type ElementSize } from "./use-element-size";

/**
 * Área que ocupa o espaço restante do card. O conteúdo fica em posição absoluta e recebe o tamanho
 * medido; por isso o gráfico cresce com o card sem empurrar a altura da linha. `minHeight` é a
 * altura mínima que o conteúdo precisa.
 */
export function MeasuredArea({
  children,
  className,
  minHeight,
}: {
  children: (size: ElementSize) => ReactNode;
  className?: string;
  minHeight: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useElementSize(ref);

  return (
    <div
      className={cn("relative min-h-(--area-min-h) min-w-0 flex-1", className)}
      ref={ref}
      style={{ "--area-min-h": `${minHeight}px` }}
    >
      <div className="absolute inset-0 min-w-0">{children(size)}</div>
    </div>
  );
}
