import ExcelJSModule from "exceljs";
import { buildSheets, type SheetModel } from "./sheetModel.ts";

export type XlsxWorkerReply = { sheets: SheetModel[] } | { error: string };

const reply = (message: XlsxWorkerReply) => self.postMessage(message);

// Leer el libro fuera del hilo principal: un archivo pesado no congela la pestaña.
self.onmessage = async (event: MessageEvent<ArrayBuffer>) => {
  try {
    const workbook = new ExcelJSModule.Workbook();
    await workbook.xlsx.load(event.data);
    reply({ sheets: buildSheets(workbook) });
  } catch (err) {
    reply({ error: err instanceof Error ? err.message : String(err) });
  }
};
