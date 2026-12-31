import { useState } from "react";
import { ToggleButton, ToggleButtonGroup, type Key } from "react-aria-components";

import { buttonStyles } from "../../../../components/Button/buttonStyles";
import { twMerge } from "../../../../utils/tailwind";
import { MeasuredArea } from "./MeasuredArea";
import { buildSankeyGraph, type SankeyLayout } from "./summary-graph";
import { SummaryCard } from "./SummaryCard";
import { NARROW_WIDTH, SummarySankey } from "./SummarySankey";
import { useMediaQuery } from "./use-media-query";

import type { MonthTotals, Side } from "./summary-model";
import type { PaintedNode } from "./summary-view";

/** Breakpoint `md` do Tailwind: abaixo dele a visão geral mostra o seletor de direção. */
const WIDE_QUERY = "(min-width: 768px)";
const MIN_HEIGHT = 300;
/** Altura por nó na coluna mais alta, e folga para o cabeçalho dos rótulos. */
const NODE_STEP = 48;
const NODE_HEADROOM = 56;

type Direction = "expenses" | "income";

/**
 * Fluxo do mês, ou o fluxo de uma categoria aberta. No celular a visão geral tem um seletor: "Para
 * onde foi" (centro → saídas) ou "De onde veio" (entradas → centro).
 */
export function SummarySankeyCard({
  onSelect,
  opened,
  overview,
  totals,
}: {
  onSelect: (node: PaintedNode) => void;
  opened: PaintedNode | null;
  overview: Record<Side, readonly PaintedNode[]>;
  totals: MonthTotals;
}) {
  const wide = useMediaQuery(WIDE_QUERY);
  const [direction, setDirection] = useState<Direction>("expenses");
  const showToggle = !wide && opened === null;
  const layout = pickLayout(wide, opened !== null, direction);
  const graph = buildSankeyGraph({ layout, opened, overview, totals });
  const minHeight = Math.max(MIN_HEIGHT, graph.tallestColumn * NODE_STEP + NODE_HEADROOM);
  const percentBase = opened ? opened.value : Math.max(totals.entries, totals.expenses);
  const title = opened ? opened.name : "De onde veio e para onde foi";
  const description = opened
    ? `Quanto de cada subcategoria compõe ${opened.name}.`
    : "Entradas, saídas e o que sobrou ou foi coberto pelo saldo.";
  const onDirectionChange = (keys: "all" | Set<Key>) => {
    if (keys === "all") {
      return;
    }

    const [key] = keys;

    if (key === "income" || key === "expenses") {
      setDirection(key);
    }
  };

  return (
    <SummaryCard
      className="min-w-0 lg:col-span-7"
      description={description}
      id="summary-flow-title"
      title={title}
    >
      <div className="flex h-full min-h-0 flex-col gap-3">
        {showToggle && (
          <ToggleButtonGroup
            aria-label="Direção do fluxo"
            className="grid grid-cols-2 gap-1 rounded-control border border-border bg-surface p-1"
            disallowEmptySelection
            onSelectionChange={onDirectionChange}
            selectedKeys={[direction]}
            selectionMode="single"
          >
            <ToggleButton className={directionToggleClassName} id="expenses">
              Para onde foi
            </ToggleButton>
            <ToggleButton className={directionToggleClassName} id="income">
              De onde veio
            </ToggleButton>
          </ToggleButtonGroup>
        )}
        <MeasuredArea minHeight={minHeight}>
          {(size) => (
            <SummarySankey
              ariaLabel={opened ? `Fluxo de ${opened.name}` : "Fluxo do mês, de entradas às saídas"}
              graph={graph}
              height={Math.max(minHeight, size.height)}
              narrow={size.width > 0 && size.width < NARROW_WIDTH}
              onSelect={onSelect}
              percentBase={percentBase}
            />
          )}
        </MeasuredArea>
      </div>
    </SummaryCard>
  );
}

function pickLayout(wide: boolean, isOpened: boolean, direction: Direction): SankeyLayout {
  if (wide) {
    return "desktop";
  }

  if (isOpened) {
    return "mobile-expenses";
  }

  return direction === "expenses" ? "mobile-expenses" : "mobile-income";
}

const directionToggleClassName = (state: { isSelected: boolean }) =>
  twMerge(
    buttonStyles({ shape: "segment", size: "sm", variant: "ghost" }),
    state.isSelected && "bg-brand-soft text-brand-hover",
  );
