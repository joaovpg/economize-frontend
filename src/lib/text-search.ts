/**
 * Normaliza um texto para comparação em buscas: remove espaços nas bordas, separa os acentos (NFD),
 * remove as marcas diacríticas e converte para minúsculas. Assim, "Alimentação", "alimentacao" e
 * "ALIMENTACAO" são equivalentes.
 */
export function normalizeSearchText(value: string): string {
  return value
    .trim()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}
