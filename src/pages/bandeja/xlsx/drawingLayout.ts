import type { CellCss } from "./cellStyle.ts";

/** Esquina anclada a una celda (índices desde cero) con su desplazamiento en píxeles. */
export interface AnchorPoint {
  col: number;
  row: number;
  x: number;
  y: number;
}

export type DrawingContent =
  | { kind: "image"; src: string }
  | { kind: "shape"; css: CellCss; text: string }
  | { kind: "line"; color: string; strokeWidth: number; flipH: boolean; flipV: boolean };

export interface RawDrawing {
  from: AnchorPoint;
  /** Esquina final; sin ella manda `size`. */
  to?: AnchorPoint;
  size?: { width: number; height: number };
  /** Porción del ancla que ocupa, en fracciones: solo cambia dentro de un grupo. */
  frame: { x: number; y: number; width: number; height: number };
  content: DrawingContent;
}

export type DrawingModel = DrawingContent & { x: number; y: number; width: number; height: number };

interface SheetGeometry {
  columnWidth: (column: number) => number;
  rowHeight: (row: number) => number;
  lastColumn: number;
  lastRow: number;
}

/** Convierte las anclas en rectángulos en píxeles medidos desde la celda A1. */
export function placeDrawings(drawings: RawDrawing[], sheet: SheetGeometry): DrawingModel[] {
  const offset = (index: number, extra: number, size: (i: number) => number) => {
    let total = 0;
    for (let i = 1; i <= index; i++) total += size(i);
    return total + Math.min(extra, size(index + 1));
  };

  return drawings
    // Lo anclado fuera de la parte dibujada de la hoja no se muestra.
    .filter(({ from }) => from.col < sheet.lastColumn && from.row < sheet.lastRow)
    .map(({ from, to, size, frame, content }) => {
      const left = offset(from.col, from.x, sheet.columnWidth);
      const top = offset(from.row, from.y, sheet.rowHeight);
      const width = to ? offset(to.col, to.x, sheet.columnWidth) - left : (size?.width ?? 0);
      const height = to ? offset(to.row, to.y, sheet.rowHeight) - top : (size?.height ?? 0);
      return {
        ...content,
        x: left + width * frame.x,
        y: top + height * frame.y,
        width: width * frame.width,
        height: height * frame.height,
      };
    });
}
