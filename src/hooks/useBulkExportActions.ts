import { useState, type ReactNode } from "react";
import type { TableSelectionAction } from "../components/ui/TableSelectionBar";
import { useReceipts } from "../context/useReceipts";

export interface BulkExport<T> {
  key: string;
  label: string;
  icon: ReactNode;
  /** Clave de los recibos. */
  action: string;
  doneTitle: string;
  failedTitle: string;
  run: (items: T[]) => Promise<void>;
}

/** Acciones de exportar lo seleccionado, una a la vez y con recibo; `detail` describe cuántos registros salieron. */
export function useBulkExportActions<T>(items: T[], exports: BulkExport<T>[], detail: (count: number) => string) {
  const receipts = useReceipts();
  const [busy, setBusy] = useState(false);

  async function runExport(entry: BulkExport<T>) {
    if (items.length === 0) return;
    try {
      setBusy(true);
      await entry.run(items);
      receipts.done({ action: entry.action, title: entry.doneTitle, detail: detail(items.length) });
    } catch {
      receipts.failed({ action: entry.action, title: entry.failedTitle });
    } finally {
      setBusy(false);
    }
  }

  const actions: TableSelectionAction[] = exports.map((entry) => ({
    key: entry.key,
    label: entry.label,
    icon: entry.icon,
    onClick: () => runExport(entry),
  }));

  return { busy, actions };
}
