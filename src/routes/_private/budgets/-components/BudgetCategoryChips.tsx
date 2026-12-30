import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Button as AriaButton, Dialog, DialogTrigger, Popover } from "react-aria-components";

import {
  describeBudgetCategoryGroup,
  type BudgetCategoryGroup,
  type BudgetCategorySummary,
} from "./budget-categories";

const MAX_LINES = 2;

// No celular o chip continua compacto; o `after` amplia só a área de toque, até perto do meio do vão.
const chipClassName =
  "relative inline-flex max-w-full min-w-0 cursor-pointer items-center gap-1 rounded-full border border-border bg-surface px-2 py-1 text-caption text-foreground transition-colors outline-none motion-reduce:transition-none after:absolute after:-inset-1 md:py-px md:after:hidden data-hovered:border-border-strong data-hovered:bg-surface-muted data-pressed:bg-surface-strong data-focus-visible:outline-2 data-focus-visible:outline-solid data-focus-visible:outline-brand";

/**
 * Quantos chips cabem em `maxLines` linhas. Depois de cada render, mede o DOM antes da pintura e
 * remove um chip por vez enquanto houver linhas demais. Quando a largura do container muda, volta
 * ao total e mede de novo.
 */
function useFittedCount(ref: RefObject<HTMLDivElement | null>, total: number, maxLines: number) {
  const [fit, setFit] = useState({ count: total });

  useLayoutEffect(() => {
    const element = ref.current;

    if (element === null || fit.count === 0) {
      return;
    }

    const rows = new Set(
      Array.from(element.children, (child) => (child instanceof HTMLElement ? child.offsetTop : 0)),
    ).size;

    if (rows > maxLines) {
      setFit({ count: fit.count - 1 });
    }
  }, [fit, maxLines, ref]);

  useEffect(() => {
    const element = ref.current;

    if (element === null) {
      return undefined;
    }

    let lastWidth = -1;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0;

      if (width !== lastWidth) {
        lastWidth = width;
        setFit({ count: total });
      }
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, [ref, total]);

  return fit.count;
}

function GroupDetails({ group }: { group: BudgetCategoryGroup }) {
  return (
    <section className="grid min-w-0 gap-2">
      <div className="grid min-w-0 gap-px">
        <h3 className="m-0 text-body-strong wrap-break-word text-foreground">{group.label}</h3>
        <p className="m-0 text-caption wrap-break-word text-muted">{group.path}</p>
      </div>
      {group.descendants.length === 0 ? (
        <p className="m-0 text-caption text-muted">Sem subcategorias.</p>
      ) : (
        <ul className="m-0 grid list-none gap-2 border-l border-border p-0 pl-3">
          {group.descendants.map((descendant) => (
            <li className="grid min-w-0 gap-px" key={descendant.id}>
              <span className="text-body wrap-break-word text-foreground">
                {descendant.label}
                {descendant.isSelected && (
                  <span className="ml-2 text-caption text-brand-hover">também selecionada</span>
                )}
              </span>
              <span className="text-caption wrap-break-word text-muted">{descendant.path}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CategoryPopover({
  ariaLabel,
  children,
  trigger,
}: {
  ariaLabel: string;
  children: ReactNode;
  trigger: ReactNode;
}) {
  return (
    <DialogTrigger>
      {trigger}
      <Popover
        className="z-50 w-max max-w-full min-w-(--trigger-width) rounded-surface border border-border bg-surface p-4 text-foreground shadow-popover outline-none"
        offset={4}
        placement="bottom start"
      >
        <Dialog
          aria-label={ariaLabel}
          className="grid max-h-full min-w-0 gap-4 overflow-y-auto outline-none"
        >
          {children}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}

function CategoryChip({ group }: { group: BudgetCategoryGroup }) {
  const descendantCount = group.descendants.length;

  return (
    <CategoryPopover
      ariaLabel={`Categorias de ${group.label}`}
      trigger={
        <AriaButton className={chipClassName}>
          <span
            className="flex min-w-0 items-center gap-1"
            title={describeBudgetCategoryGroup(group)}
          >
            <span className="min-w-0 truncate">{group.label}</span>
            {descendantCount > 0 && (
              <span className="shrink-0 rounded-full bg-surface-muted px-1 text-muted tabular-nums">
                +{descendantCount}
              </span>
            )}
          </span>
        </AriaButton>
      }
    >
      <GroupDetails group={group} />
    </CategoryPopover>
  );
}

function ChipLines({ summary }: { summary: BudgetCategorySummary }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const total = summary.groups.length;
  const visibleCount = useFittedCount(containerRef, total, MAX_LINES);
  const hiddenCount = total - visibleCount;

  return (
    <div className="flex min-w-0 flex-wrap items-start gap-2 md:gap-1" ref={containerRef}>
      {summary.groups.slice(0, visibleCount).map((group) => (
        <CategoryChip group={group} key={group.id} />
      ))}
      {hiddenCount > 0 && (
        <CategoryPopover
          ariaLabel="Categorias do orçamento"
          trigger={
            <AriaButton
              aria-label={`+${hiddenCount} categorias, ver todas`}
              className={chipClassName}
            >
              +{hiddenCount}
            </AriaButton>
          }
        >
          <p className="m-0 text-caption text-muted">
            {total} {total === 1 ? "selecionada" : "selecionadas"} · {summary.totalCount} no total
          </p>
          {summary.groups.map((group) => (
            <GroupDetails group={group} key={group.id} />
          ))}
        </CategoryPopover>
      )}
    </div>
  );
}

/**
 * Categorias escolhidas no orçamento, em chips que cabem em duas linhas. O que sobra vira um "+N"
 * que abre a lista completa. O bloco é remontado quando as categorias mudam, para refazer a
 * medição.
 */
export function BudgetCategoryChips({ summary }: { summary: BudgetCategorySummary }) {
  const signature = summary.groups
    .map((group) => `${group.id}:${group.label}:${group.descendants.length}`)
    .join("|");

  return <ChipLines key={signature} summary={summary} />;
}
