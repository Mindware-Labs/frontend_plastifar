// A dónde ir tras iniciar sesión: la pantalla que se pidió sin sesión (por ejemplo, desde un correo).

let leftOnPurpose = false;

/** Cerrar sesión a propósito no deja recordada la pantalla para quien entre después. */
export function markSignedOut(value: boolean): void {
  leftOnPurpose = value;
}

/** Estado con el que se manda al login desde una pantalla protegida. */
export function loginState(path: string): { from: string } | undefined {
  return leftOnPurpose ? undefined : { from: path };
}

/** Solo rutas propias: una dirección externa colada en el estado lleva al inicio. */
export function destinationAfterLogin(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") && !from.startsWith("/\\")
    ? from
    : "/";
}
