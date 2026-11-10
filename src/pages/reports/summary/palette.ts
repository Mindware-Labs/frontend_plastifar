/**
 * Colores categóricos del resumen, validados con validate_palette.js (dataviz,
 * modo claro, todos los pares): cada uno pasa la banda de luminosidad, el piso
 * de croma y ≥ 3:1 contra el blanco. El color sigue a la CATEGORÍA, no a su
 * puesto: si mañana el portal supera al correo, cada uno conserva el suyo.
 * El rojo de marca no aparece: queda para la acción primaria y el error.
 *
 * Canal (peor par: portal↔teléfono ΔE 9,2 deutan, 5,4 tritan; la fila rotulada
 * con cifra y % de cada segmento es la codificación secundaria):
 *   correo #2F5FD0 5,7:1 · teléfono #996111 5,2:1 · portal #0A8F6A 4,1:1 · manual #A3369A 5,9:1
 * Prioridad, ordinal de cálido a frío (peor par: normal↔alta ΔE 9,4 protan, 7,0 tritan).
 * Emergencia va en naranja profundo, no en el rojo de «vencido»:
 *   emergencia #C2410C 5,2:1 · alta #A3369A 5,9:1 · normal #2F5FD0 5,7:1 · baja #0A8F6A 4,1:1
 */
export const CHANNEL_COLORS: Record<string, string> = {
  Correo: "#2F5FD0",
  Teléfono: "#996111",
  Portal: "#0A8F6A",
  Manual: "#A3369A",
};

export const PRIORITY_COLORS: Record<string, string> = {
  Emergencia: "#C2410C",
  Alta: "#A3369A",
  Normal: "#2F5FD0",
  Baja: "#0A8F6A",
};

/** Una categoría que el mapa no conoce (un canal nuevo) cae en gris neutro, rotulado igual. */
/** Una categoría que el mapa no conoce (un canal nuevo) cae en gris neutro, rotulado igual. */
export const UNKNOWN = "#6E7583";

/** Barras de «Por motivo»: una sola serie en azul de gráfica (6,2:1), la marca del período anterior en pizarra (9,6:1). */
export const MOTIVE_BAR = "#2456D6";
export const PREVIOUS_MARK = "#3D4557";
