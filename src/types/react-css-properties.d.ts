/** Propriedade customizada das barras com largura dinâmica, usada como `w-(--pct)`. */
export type ProgressCssVariable = "--pct";

declare module "react" {
  interface CSSProperties {
    /** Valor dinâmico em porcentagem (ex.: "42%"), consumido por classes como `w-(--pct)`. */
    "--pct"?: string;
  }
}
