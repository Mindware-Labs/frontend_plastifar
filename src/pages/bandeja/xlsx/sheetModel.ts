import type { Cell, CellValue, Style, Workbook, Worksheet } from "exceljs";
import { formatDate, formatNumber } from "./cellFormat.ts";
import { placeDrawings, type DrawingModel, type RawDrawing } from "./drawingLayout.ts";
import { borderCss, cellCss, themePalette, type CellCss } from "./cellStyle.ts";

export interface SheetCell {
  column: number;
  text: string;
  css: CellCss;
  colSpan?: number;
  rowSpan?: number;
  height: number;
  /** Ancho disponible para el texto: la celda más las vacías de la derecha que puede invadir. */
  textWidth: number;
}

export interface SheetModel {
  name: string;
  columns: { index: number; label: string; width: number }[];
  rows: { index: number; height: number; cells: SheetCell[] }[];
  drawings: DrawingModel[];
  /** La hoja es más grande de lo que se dibuja. */
  truncated: boolean;
}

// Topes para que una hoja enorme no congele la pestaña al dibujarse.
export const MAX_ROWS = 2000;
export const MAX_COLUMNS = 100;
const MAX_CELLS = 40_000;

interface Merge {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

export function columnLabel(column: number): string {
  let label = "";
  for (let rest = column; rest > 0; rest = Math.floor((rest - 1) / 26)) {
    label = String.fromCharCode(65 + ((rest - 1) % 26)) + label;
  }
  return label;
}

function parseRange(range: string): Merge | null {
  const match = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(range);
  if (!match) return null;
  const column = (letters: string) => [...letters].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0);
  return { left: column(match[1]), top: Number(match[2]), right: column(match[3]), bottom: Number(match[4]) };
}

/** Texto visible de la celda; las fórmulas muestran el último valor que guardó Excel. */
export function cellText(value: CellValue, format?: string): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return formatNumber(value, format);
  if (typeof value === "boolean") return value ? "VERDADERO" : "FALSO";
  if (value instanceof Date) return formatDate(value, format);
  if ("richText" in value) return value.richText.map((part) => part.text).join("");
  if ("hyperlink" in value) return cellText(value.text as CellValue, format);
  if ("error" in value) return String(value.error);
  if ("result" in value) return cellText(value.result as CellValue, format);
  return "";
}

function defaultAlign(value: CellValue): string {
  const shown = value && typeof value === "object" && "result" in value ? value.result : value;
  if (typeof shown === "number" || shown instanceof Date) return "right";
  return typeof shown === "boolean" ? "center" : "left";
}

/** Última fila y columna con contenido o formato visible. */
function usedRange(sheet: Worksheet, merges: Merge[]) {
  let rows = 0;
  let columns = 0;
  const reach = (row: number, column: number) => {
    rows = Math.max(rows, row);
    columns = Math.max(columns, column);
  };

  sheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    row.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
      const { fill, border } = cell.style;
      const painted =
        (fill?.type === "pattern" && fill.pattern !== "none") ||
        Boolean(border?.top?.style || border?.bottom?.style || border?.left?.style || border?.right?.style);
      if (painted || cellText(cell.value) !== "") reach(rowNumber, columnNumber);
    });
  });
  for (const merge of merges) {
    if (cellText(sheet.getCell(merge.top, merge.left).value) !== "") reach(merge.bottom, merge.right);
  }

  return { rows, columns };
}

function visibleIndexes(last: number, limit: number, isHidden: (index: number) => boolean) {
  const indexes: number[] = [];
  let index = 1;
  for (; index <= last && indexes.length < limit; index++) {
    if (!isHidden(index)) indexes.push(index);
  }
  return { indexes, truncated: index <= last };
}

const GRID_LINE = "1px solid #e2e2e5";
const NO_LINE = "1px solid transparent";

// El ancho de Excel va en caracteres (ya con su margen); el alto, en puntos.
const columnWidth = (sheet: Worksheet, c: number) =>
  Math.round((sheet.getColumn(c).width ?? sheet.properties.defaultColWidth ?? 9.14) * 7);
const rowHeight = (sheet: Worksheet, r: number) =>
  Math.round(((sheet.findRow(r)?.height ?? sheet.properties.defaultRowHeight ?? 15) * 4) / 3);
const isFilled = (style: Partial<Style>) => style.fill?.type === "pattern" && style.fill.pattern !== "none";

/** Estilo que se ve en la posición: una celda que el archivo no guarda hereda el de su columna. */
function styleAt(sheet: Worksheet, row: number | undefined, column: number | undefined): Partial<Style> {
  if (column === undefined) return {};
  const cell = row === undefined ? undefined : sheet.findRow(row)?.findCell(column);
  return cell?.style ?? sheet.getColumn(column).style ?? {};
}

function buildSheet(sheet: Worksheet, palette: string[], drawings: RawDrawing[]): SheetModel {
  const merges = (sheet.model.merges ?? []).map(parseRange).filter((merge): merge is Merge => merge !== null);
  const used = usedRange(sheet, merges);
  // Las imágenes y formas también ocupan hoja, aunque debajo no haya datos.
  for (const { from, to } of drawings) {
    const end = to ?? from;
    used.rows = Math.max(used.rows, end.row + 1);
    used.columns = Math.max(used.columns, end.col + 1);
  }

  const columns = visibleIndexes(used.columns, MAX_COLUMNS, (c) => Boolean(sheet.getColumn(c).hidden));
  const rowLimit = Math.min(MAX_ROWS, Math.floor(MAX_CELLS / Math.max(columns.indexes.length, 1)));
  const rows = visibleIndexes(used.rows, rowLimit, (r) => Boolean(sheet.findRow(r)?.hidden));

  // Para cada celda combinada, qué rectángulo visible la contiene.
  const merged = new Map<string, { master: Merge; rows: number[]; columns: number[] }>();
  for (const merge of merges) {
    const area = {
      master: merge,
      rows: rows.indexes.filter((r) => r >= merge.top && r <= merge.bottom),
      columns: columns.indexes.filter((c) => c >= merge.left && c <= merge.right),
    };
    for (const r of area.rows) for (const c of area.columns) merged.set(`${r}:${c}`, area);
  }

  const find = (r: number | undefined, c: number | undefined): Cell | undefined =>
    r === undefined || c === undefined ? undefined : sheet.findRow(r)?.findCell(c);

  const showGrid = sheet.views?.[0]?.showGridLines !== false;
  const widths = new Map(columns.indexes.map((c) => [c, columnWidth(sheet, c)]));
  const heights = new Map(rows.indexes.map((r) => [r, rowHeight(sheet, r)]));
  const sum = (sizes: Map<number, number>, indexes: number[]) =>
    indexes.reduce((total, index) => total + sizes.get(index)!, 0);

  const model: SheetModel = {
    name: sheet.name,
    truncated: rows.truncated || columns.truncated,
    columns: columns.indexes.map((c) => ({
      index: c,
      label: columnLabel(c),
      width: widths.get(c)!,
    })),
    rows: [],
    drawings: placeDrawings(drawings, {
      columnWidth: (c) => (sheet.getColumn(c).hidden ? 0 : columnWidth(sheet, c)),
      rowHeight: (r) => (sheet.findRow(r)?.hidden ? 0 : rowHeight(sheet, r)),
      lastColumn: columns.indexes.at(-1) ?? 0,
      lastRow: rows.indexes.at(-1) ?? 0,
    }),
  };

  rows.indexes.forEach((r, rowAt) => {
    const cells: SheetCell[] = [];

    columns.indexes.forEach((c, columnAt) => {
      const area = merged.get(`${r}:${c}`);
      if (area && (area.rows[0] !== r || area.columns[0] !== c)) return;

      const source = area ? sheet.getCell(area.master.top, area.master.left) : find(r, c);
      const value = source?.value ?? null;
      const style = source?.style ?? styleAt(sheet, r, c);
      const text = cellText(value, source?.numFmt);
      const css = cellCss(style, palette, defaultAlign(value));

      const colSpan = area?.columns.length ?? 1;
      const rowSpan = area?.rows.length ?? 1;
      const lastRow = rows.indexes[rowAt + rowSpan - 1];
      const lastColumn = columns.indexes[columnAt + colSpan - 1];
      const nextRow = rows.indexes[rowAt + rowSpan];
      const nextColumn = columns.indexes[columnAt + colSpan];

      // Cada celda pinta su derecha y su base, tomando prestado el borde de la vecina si ella no lo define.
      const edge = (...candidates: (string | undefined)[]) => candidates.find(Boolean);
      const right = edge(
        borderCss(find(r, lastColumn)?.style.border?.right, palette),
        borderCss(find(r, nextColumn)?.style.border?.left, palette),
      );
      const bottom = edge(
        borderCss(find(lastRow, c)?.style.border?.bottom, palette),
        borderCss(find(nextRow, c)?.style.border?.top, palette),
      );
      // Como en Excel, una celda con relleno tapa la cuadrícula que la rodea.
      const gridBeside = (row: number | undefined, column: number | undefined) =>
        showGrid && !isFilled(style) && !isFilled(styleAt(sheet, row, column)) ? GRID_LINE : NO_LINE;
      css.borderRight = right ?? gridBeside(r, nextColumn);
      css.borderBottom = bottom ?? gridBeside(nextRow, c);
      if (rowAt === 0) {
        const top = borderCss(source?.style.border?.top, palette);
        if (top) css.borderTop = top;
      }
      if (columnAt === 0) {
        const left = borderCss(source?.style.border?.left, palette);
        if (left) css.borderLeft = left;
      }

      // El texto invade las celdas vacías de la derecha y se corta en la primera ocupada.
      let textWidth = sum(widths, columns.indexes.slice(columnAt, columnAt + colSpan));
      if (!area && typeof value !== "number" && css.textAlign === "left" && !css.whiteSpace) {
        for (const next of columns.indexes.slice(columnAt + 1)) {
          if (merged.has(`${r}:${next}`) || cellText(find(r, next)?.value ?? null) !== "") break;
          textWidth += widths.get(next)!;
        }
      }

      cells.push({
        column: c,
        text,
        css,
        height: sum(heights, rows.indexes.slice(rowAt, rowAt + rowSpan)),
        textWidth,
        ...(colSpan > 1 && { colSpan }),
        ...(rowSpan > 1 && { rowSpan }),
      });
    });

    model.rows.push({ index: r, height: heights.get(r)!, cells });
  });

  return model;
}

/** Hojas visibles del libro, listas para dibujar y para enviar desde el worker. */
export function buildSheets(workbook: Workbook, drawings = new Map<string, RawDrawing[]>()): SheetModel[] {
  const themes = (workbook as unknown as { _themes?: Record<string, string> })._themes;
  const palette = themePalette(themes?.theme1);
  return workbook.worksheets
    .filter((sheet) => !sheet.state || sheet.state === "visible")
    .map((sheet) => buildSheet(sheet, palette, drawings.get(sheet.name) ?? []));
}
