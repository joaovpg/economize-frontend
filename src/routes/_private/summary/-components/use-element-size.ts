import { useEffect, useState, type RefObject } from "react";

export type ElementSize = { width: number; height: number };

const NO_SIZE: ElementSize = { height: 0, width: 0 };

/** Tamanho da área de conteúdo de um elemento, atualizado quando ele muda de tamanho. */
export function useElementSize<TElement extends HTMLElement>(
  ref: RefObject<TElement | null>,
): ElementSize {
  const [size, setSize] = useState<ElementSize>(NO_SIZE);

  useEffect(() => {
    const element = ref.current;

    if (!element) {
      return undefined;
    }

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) {
        return;
      }

      const { height, width } = entry.contentRect;

      setSize((current) =>
        current.width === width && current.height === height ? current : { height, width },
      );
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, [ref]);

  return size;
}
