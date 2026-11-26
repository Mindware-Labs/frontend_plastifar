import { memo, useState } from "react";
import type { CSSProperties } from "react";
import { Spinner } from "../../components/ui/Spinner";
import { SheetDrawings } from "./xlsx/SheetDrawings";
import type { SheetCell, SheetModel } from "./xlsx/sheetModel";
import { useXlsxSheets } from "./xlsx/useXlsxSheets";

const ROW_HEADER_WIDTH = 44;
const COLUMN_HEADER_HEIGHT = 24;
const JUSTIFY: Record<string, string> = { top: "flex-start", middle: "center", bottom: "flex-end" };

/** Caja de alto fijo: las filas miden como en Excel y los dibujos caen en su sitio. */
function contentStyle({ css, height, textWidth }: SheetCell): CSSProperties {
  const borders = parseInt(String(css.borderTop ?? 0), 10) + parseInt(String(css.borderBottom ?? 0), 10);
  return {
    height: Math.max(height - borders, 0),
    width: textWidth - 1,
    justifyContent: JUSTIFY[String(css.verticalAlign)],
    paddingLeft: css.paddingLeft ?? 2,
  };
}
const headerClass = "border-line-strong bg-fill text-center text-[11px] font-medium text-subtle select-none";

const SheetTable = memo(function SheetTable({ sheet }: { sheet: SheetModel }) {
  const width = sheet.columns.reduce((total, column) => total + column.width, ROW_HEADER_WIDTH);

  return (
    <div className="relative isolate" style={{ width }}>
      <table
        className="table-fixed border-separate border-spacing-0 bg-white font-[Calibri,Carlito,sans-serif] text-[14.67px] leading-[1.15] text-black"
        style={{ width }}
      >
        <colgroup>
          <col style={{ width: ROW_HEADER_WIDTH }} />
          {sheet.columns.map((column) => (
            <col key={column.index} style={{ width: column.width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th className={`${headerClass} sticky top-0 left-0 z-20 h-6 border-r border-b`} />
            {sheet.columns.map((column) => (
              <th key={column.index} scope="col" className={`${headerClass} sticky top-0 z-10 h-6 border-r border-b`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.rows.map((row) => (
            <tr key={row.index} style={{ height: row.height }}>
              <th scope="row" className={`${headerClass} sticky left-0 z-10 border-r border-b p-0`}>
                <div className="flex items-center justify-center overflow-hidden leading-none" style={{ height: row.height - 1 }}>
                  {row.index}
                </div>
              </th>
              {row.cells.map((cell) => (
                <td
                  key={cell.column}
                  colSpan={cell.colSpan}
                  rowSpan={cell.rowSpan}
                  className="overflow-visible p-0 whitespace-nowrap"
                  style={{ ...cell.css, paddingLeft: 0 }}
                >
                  <div
                    className="flex flex-col overflow-hidden pr-0.5"
                    style={contentStyle(cell)}
                    title={cell.text.length > 24 ? cell.text : undefined}
                  >
                    {cell.text && <span className="block shrink-0">{cell.text}</span>}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <SheetDrawings drawings={sheet.drawings} left={ROW_HEADER_WIDTH} top={COLUMN_HEADER_HEIGHT} />
    </div>
  );
});

interface XlsxViewerProps {
  url: string;
  /** El archivo no se pudo descargar o leer: el modal ofrece solo la descarga. */
  onUnavailable: () => void;
}

/** Vista de solo lectura de un .xlsx: datos y formato básico, sin gráficos ni imágenes. */
export function XlsxViewer({ url, onUnavailable }: XlsxViewerProps) {
  const sheets = useXlsxSheets(url, onUnavailable);
  const [selected, setSelected] = useState(0);

  if (!sheets) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const sheet = sheets[selected] ?? sheets[0];

  return (
    <div className="flex h-full flex-col">
      {/* La clave reinicia el desplazamiento al cambiar de hoja. */}
      <div key={selected} className="min-h-0 flex-1 overflow-auto bg-white">
        {sheet.rows.length > 0 ? (
          <SheetTable sheet={sheet} />
        ) : (
          <p className="flex h-full items-center justify-center text-[12.5px] text-subtle">Esta hoja está vacía.</p>
        )}
      </div>

      {sheet.truncated && (
        <p className="shrink-0 border-t border-line bg-white px-3 py-1.5 text-[11.5px] text-warn">
          Se muestra solo una parte de la hoja. Descarga el archivo para verla completa.
        </p>
      )}

      {sheets.length > 1 && (
        <div role="tablist" aria-label="Hojas" className="flex shrink-0 gap-1 overflow-x-auto border-t border-line bg-white px-2 py-1.5">
          {sheets.map((item, position) => (
            <button
              key={item.name}
              type="button"
              role="tab"
              aria-selected={item === sheet}
              onClick={() => setSelected(position)}
              className={`shrink-0 cursor-pointer rounded-md px-3 py-1 text-[12px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/20 ${
                item === sheet ? "bg-fill text-ink" : "text-subtle hover:bg-line-soft hover:text-ink"
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
