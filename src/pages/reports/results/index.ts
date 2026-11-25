/**
 * Un renderizador por reporte, no uno por endpoint.
 *
 * `/api/reports/quality` devuelve de una vez el ritmo mensual, el tiempo medio
 * de cierre y las notas de credito: son tres reportes del catalogo, y el
 * generador ensena solo el que se pidio. Antes la pantalla los apilaba los tres
 * siempre, y quien buscaba uno tenia que recorrer los otros dos.
 */

export { AuditSliceResult } from "./AuditSliceResult";
export { ClientsResult } from "./ClientsResult";
export { QualityResult } from "./QualityResult";
export { SlaResult } from "./SlaResult";
export { VerdictsResult } from "./VerdictsResult";
