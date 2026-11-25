/** Aviso para quien tiene abierta una versión anterior: tras un despliegue, sus fragmentos ya no existen en el servidor. */
export const STALE_BUILD_MESSAGE = "Hay una versión nueva de la aplicación. Recarga la página e inténtalo de nuevo.";

/** El navegador no pudo descargar un fragmento cargado bajo demanda (el texto cambia según el navegador). */
export function isStaleBuildError(err: unknown): boolean {
  const text = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  return /dynamically imported module|importing a module script failed|unable to preload/i.test(text);
}
