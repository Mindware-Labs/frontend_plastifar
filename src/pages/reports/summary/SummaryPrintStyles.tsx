import { fmtRange } from "./format";

/**
 * Hoja de impresión del resumen: A4 vertical, encabezado y numeración de
 * página en los márgenes, y ningún bloque partido entre dos hojas.
 *
 * Se monta solo mientras el resumen está en pantalla, así que no toca la
 * impresión de ningún otro módulo. «Descargar PDF» abre el diálogo nativo del
 * navegador con «Guardar como PDF»: el texto sale vectorial y seleccionable, a
 * diferencia de la captura rasterizada de PrintSheet, que además va en carta y
 * no numera páginas.
 *
 * Las cajas de margen (@top-left, @bottom-right) las dibuja Chromium desde la
 * versión 131. En un navegador que no las soporte el informe sigue completo: el
 * encabezado de la primera hoja vive en el propio documento (PrintHeading).
 */
export function SummaryPrintStyles({ from, to }: { from: string; to: string }) {
  const label = `Plastifar · Resumen del período · ${fmtRange(from, to)}`.replace(/"/g, "'");

  return (
    <style>{`
      @page {
        size: A4 portrait;
        margin: 14mm 12mm 16mm 12mm;
        @top-left { content: "${label}"; font: 500 8.5px "Geist Variable", sans-serif; color: #6d6d76; }
        @bottom-left { content: "Uso interno · datos del panel de operaciones"; font: 8.5px "Geist Variable", sans-serif; color: #6d6d76; }
        @bottom-right { content: "Página " counter(page) " de " counter(pages); font: 500 8.5px "Geist Variable", sans-serif; color: #6d6d76; }
      }
      @page :first { @top-left { content: none; } }
      @media print {
        html, body, #root {
          background: #ffffff !important;
          height: auto !important;
          min-height: 0 !important;
          overflow: visible !important;
        }
        * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .no-print { display: none !important; }
        [data-report-root], [data-report-root] > div { padding: 0 !important; margin: 0 !important; }
        /* En papel no hay scroll: las tablas se ajustan al ancho de la hoja. */
        [data-report-root] .overflow-x-auto { overflow: visible !important; }
        [data-report-root] table { min-width: 0 !important; width: 100% !important; }
        [data-report-root] .report-block { break-inside: avoid; page-break-inside: avoid; }
        /* Las tablas largas se parten entre hojas: repiten su cabecera y no
           cortan una fila, y el título de la caja no queda huérfano al pie. */
        /* En bloque, no en flex: Chromium fragmenta mal una caja flex (perdía la
           última fila y dejaba la cabecera sola al pie). */
        [data-report-root] .report-table,
        [data-report-root] .report-table > div { display: block !important; height: auto !important; overflow: visible !important; }
        [data-report-root] .report-table > header { break-after: avoid; page-break-after: avoid; break-inside: avoid; }
        [data-report-root] .report-table thead { display: table-header-group; }
        [data-report-root] .report-table tbody tr:first-child,
        [data-report-root] .report-table thead tr { break-before: avoid; page-break-before: avoid; }
        [data-report-root] section:not(.report-table), [data-report-root] table tr { break-inside: avoid; }
        [data-report-root] a { color: inherit !important; text-decoration: none !important; }
        [data-report-root] details { display: none !important; }
      }
    `}</style>
  );
}
