import { memo, useState } from "react";
import { Spinner } from "../../components/ui/Spinner";
import type { SheetModel } from "./xlsx/sheetModel";
import { useXlsxSheets } from "./xlsx/useXlsxSheets";

const ROW_HEADER_WIDTH = 44;
const headerClass = "border-line-strong bg-fill text-center text-[11px] font-medium text-subtle select-none";

const SheetTable = memo(function SheetTable({ sheet }: { sheet: SheetModel }) {
  const width = sheet.columns.reduce((total, column) => total + column.width, ROW_HEADER_WIDTH);
  const gridClass = sheet.showGridLines ? "border-r border-b border-line" : "";

  return (
    <table
      className="table-fixed border-separate border-spacing-0 bg-white font-sans text-[14.67px] leading-tight text-black"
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
            <th scope="row" className={`${headerClass} sticky left-0 z-10 border-r border-b`}>
              {row.index}
            </th>
            {row.cells.map((cell) => (
              <td
                key={cell.column}
                colSpan={cell.colSpan}
                rowSpan={cell.rowSpan}
                className={`px-[3px] py-px ${gridClass} ${
                  cell.spill ? "overflow-visible whitespace-nowrap" : "overflow-hidden whitespace-nowrap"
                }`}
                style={cell.css}
                title={cell.text.length > 24 ? cell.text : undefined}
              >
                {cell.text}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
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
      <div key={selected} className="min-h-0 flex-1 overflow-auto">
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
