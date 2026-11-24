/**
 * Convierte la primera hoja de un .xlsx en el CSV que espera
 * POST /api/settings/products/import (docs/plan/07). Así el maestro de
 * productos terminados se carga tal como lo entrega Plastifar, sin pasar por
 * «Guardar como CSV», y el servidor no necesita leer Excel.
 *
 * Cada fila de la hoja es una línea del CSV, también las vacías: los rechazos
 * que devuelve el servidor citan la misma fila que se ve en Excel.
 */
export async function xlsxToCsvFile(file: File): Promise<File> {
  const ExcelJSModule = await import("exceljs");
  const ExcelJS = ExcelJSModule.default || ExcelJSModule;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());

  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("El archivo de Excel no tiene ninguna hoja.");

  const columns = sheet.columnCount;
  const lines: string[] = [];
  for (let r = 1; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const cells: string[] = [];
    for (let c = 1; c <= columns; c++) cells.push(csvField(cellText(row.getCell(c).value)));
    lines.push(cells.every((cell) => cell === "") ? "" : cells.join(","));
  }

  const csvName = file.name.replace(/\.xlsx$/i, "") + ".csv";
  return new File([lines.join("\n")], csvName, { type: "text/csv" });
}

type CellValue = import("exceljs").CellValue;

/** Texto visible de una celda. Los códigos llegan como número y se escriben sin decimales. */
function cellText(value: CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "VERDADERO" : "FALSO";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if ("richText" in value) return value.richText.map((part) => part.text).join("");
  if ("text" in value && typeof value.text === "string") return value.text;
  if ("result" in value) return cellText(value.result as CellValue);
  if ("error" in value) return "";
  return "";
}

/**
 * Campo CSV. El servidor no admite saltos de línea dentro de un campo, así que
 * un salto dentro de la celda pasa a ser un espacio.
 */
function csvField(raw: string): string {
  const text = raw.replace(/\r\n|\r|\n/g, " ");
  return /[",;]/.test(text) || text !== text.trim() ? `"${text.replace(/"/g, '""')}"` : text;
}
