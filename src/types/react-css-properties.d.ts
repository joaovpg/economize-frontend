/** Propriedade customizada das barras com largura dinâmica, usada como `w-(--pct)`. */
export type ProgressCssVariable = "--pct";

declare module "react" {
  interface CSSProperties {
    /** Valor dinâmico em porcentagem (ex.: "42%"), consumido por classes como `w-(--pct)`. */
    "--pct"?: string;
    /** Cor dinâmica de um marcador (ex.: "var(--color-category-1)"), consumida como `bg-(--cor)`. */
    "--cor"?: string;
    /** Diâmetro do anel da rosca (ex.: "240px"), consumido por `size-(--diameter)`. */
    "--diameter"?: string;
    /** Altura mínima de uma área medida (ex.: "260px"), consumida por `min-h-(--area-min-h)`. */
    "--area-min-h"?: string;
  }
}
