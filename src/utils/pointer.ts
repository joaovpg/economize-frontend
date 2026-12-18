/**
 * Indica se o dispositivo aponta com mouse ou trackpad. Em toque, o foco automático abre o teclado
 * virtual e desloca a tela, por isso ele só deve acontecer quando esta função retorna `true`.
 */
export function hasFinePointer(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}
