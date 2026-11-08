import { useState } from "react";
import { ticketsApi } from "../../../api/tickets";
import { useReceipts } from "../../../context/useReceipts";
import type { TicketStaffOptionResponse } from "../../../types/api";
import { bulkResultDetail } from "./ticketListModel";

export type TicketBulkModal = "asignar" | "prioridad" | null;

interface UseTicketBulkActionsOptions {
  bulkModal: TicketBulkModal;
  setBulkModal: (modal: TicketBulkModal) => void;
  selectedIds: ReadonlySet<number>;
  clearSelection: () => void;
  refresh: () => void;
}

/** Asignar o cambiar la prioridad de los tickets marcados, con el recibo de cuántos se actualizaron. */
export function useTicketBulkActions({ bulkModal, setBulkModal, selectedIds, clearSelection, refresh }: UseTicketBulkActionsOptions) {
  const receipts = useReceipts();
  const [bulkStaffId, setBulkStaffId] = useState("");
  const [bulkPriority, setBulkPriority] = useState("Normal");
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [staffOptions, setStaffOptions] = useState<TicketStaffOptionResponse[]>([]);

  /** El personal asignable se pide la primera vez que hace falta. */
  function openBulkAssign() {
    if (staffOptions.length === 0) {
      ticketsApi
        .createOptions()
        .then((opts) => setStaffOptions(opts.assignableStaff))
        .catch(() => {});
    }
    setBulkModal("asignar");
  }

  async function runBulk(
    action: "asignar-lote" | "prioridad-lote",
    request: () => Promise<{ updatedCount: number; totalRequested: number }>,
    title: string,
    failedTitle: string,
  ) {
    setBulkSubmitting(true);
    try {
      const result = await request();
      setBulkModal(null);
      clearSelection();
      refresh();
      receipts.done({ action, title, detail: bulkResultDetail(result) });
    } catch (err) {
      receipts.failed({ action, title: failedTitle, detail: err instanceof Error ? err.message : undefined });
    } finally {
      setBulkSubmitting(false);
    }
  }

  const assign = () =>
    runBulk(
      "asignar-lote",
      () =>
        ticketsApi.bulkAssign({
          ticketIds: Array.from(selectedIds),
          staffId: bulkStaffId ? Number(bulkStaffId) : null,
        }),
      bulkStaffId ? "Tickets asignados" : "Tickets sin asignar",
      "No se pudieron asignar",
    );

  const changePriority = () =>
    runBulk(
      "prioridad-lote",
      () => ticketsApi.bulkPriority({ ticketIds: Array.from(selectedIds), priority: bulkPriority }),
      `Prioridad cambiada a ${bulkPriority}`,
      "No se pudo cambiar la prioridad",
    );

  return {
    bulkModal,
    bulkStaffId,
    setBulkStaffId,
    bulkPriority,
    setBulkPriority,
    bulkSubmitting,
    staffOptions,
    openBulkAssign,
    openBulkPriority: () => setBulkModal("prioridad"),
    /** Mientras se envía no se puede cerrar el diálogo. */
    closeBulkModal: () => {
      if (!bulkSubmitting) setBulkModal(null);
    },
    assign,
    changePriority,
  };
}

export type TicketBulkActions = ReturnType<typeof useTicketBulkActions>;
