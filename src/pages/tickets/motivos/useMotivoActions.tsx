import { Ban, CheckCircle2, Trash2, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../../api/client";
import { ticketTopicsApi } from "../../../api/ticketTopics";
import type { ConfirmTone } from "../../../components/ui/ConfirmDialog";
import type { TableSelectionAction } from "../../../components/ui/TableSelectionBar";
import { useCatalogActions } from "../../../hooks/useCatalogActions";
import { useActionErrorReceipt } from "../../../hooks/useNoticeReceipts";
import type { TicketTopicResponse } from "../../../types/api";
import { bulkDeleteShortfall, type MotivoBulkAction } from "./motivoListModel";

/** Cada acción en lote da nombre al botón, al título («Activar 3 motivos») y a la confirmación. */
const BULK_ACTIONS: {
  key: MotivoBulkAction;
  label: string;
  icon: LucideIcon;
  iconClass: string;
  tone: ConfirmTone;
  description: string;
}[] = [
  {
    key: "activate",
    label: "Activar",
    icon: CheckCircle2,
    iconClass: "text-emerald-600",
    tone: "warn",
    description: "Volverán a ofrecerse al crear o clasificar tickets.",
  },
  {
    key: "deactivate",
    label: "Desactivar",
    icon: Ban,
    iconClass: "text-amber-600",
    tone: "warn",
    description: "Dejarán de ofrecerse en tickets nuevos. Los tickets que ya los usan no cambian.",
  },
  {
    key: "delete",
    label: "Eliminar",
    icon: Trash2,
    iconClass: "text-rose-600",
    tone: "danger",
    description: "Solo se borran los que ningún ticket usa. El resto se omitirá y tendrás que desactivarlos.",
  },
];

interface MotivoActionsOptions {
  selectedIds: ReadonlySet<number>;
  clearSelection: () => void;
  refresh: () => void;
}

/** Alta, edición y acciones por fila o en lote sobre los motivos; los fallos salen como aviso. */
export function useMotivoActions({ selectedIds, clearSelection, refresh }: MotivoActionsOptions) {
  const { modal, setModal, busyId, setBusyId, ask, dialog } = useCatalogActions<TicketTopicResponse>();
  const [actionError, setActionError] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  useActionErrorReceipt(actionError, "motivos-action");

  async function runBulk(action: MotivoBulkAction) {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    setActionError(null);
    try {
      const result = await ticketTopicsApi.bulk({ ids: Array.from(selectedIds), action });
      const shortfall = bulkDeleteShortfall(action, result);
      if (shortfall) setActionError(shortfall);
      clearSelection();
      refresh();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "No se pudo completar la acción en lote");
    } finally {
      setBulkBusy(false);
    }
  }

  async function run(id: number, action: () => Promise<unknown>) {
    setBusyId(id);
    setActionError(null);
    try {
      await action();
      // Relee la página: totales y contadores los manda el servidor, no se adivinan aquí.
      refresh();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "No se pudo completar la acción");
    } finally {
      setBusyId(null);
    }
  }

  /** Desactivar pide confirmación; activar se aplica directo. */
  function askToggleActive(topic: TicketTopicResponse) {
    if (topic.isActive) {
      ask({
        tone: "warn",
        icon: Ban,
        title: "Desactivar motivo",
        description: (
          <>
            <strong className="font-semibold text-ink">{topic.name}</strong> dejará de ofrecerse al
            crear tickets. Los {topic.ticketCount} que ya lo usan lo conservan.
          </>
        ),
        confirmLabel: "Desactivar",
        onConfirm: () => run(topic.id, () => ticketTopicsApi.setActive(topic.id, false)),
      });
      return;
    }

    void run(topic.id, () => ticketTopicsApi.setActive(topic.id, true));
  }

  function askDelete(topic: TicketTopicResponse) {
    ask({
      tone: "danger",
      icon: Trash2,
      title: "Eliminar motivo",
      description: (
        <>
          Se eliminará <strong className="font-semibold text-ink">{topic.name}</strong> del catálogo.
          Si algún ticket lo usa, el borrado se rechaza y tendrás que desactivarlo.
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: () => run(topic.id, () => ticketTopicsApi.remove(topic.id)),
    });
  }

  const bulkActions: TableSelectionAction[] = BULK_ACTIONS.map(
    ({ key, label, icon: Icon, iconClass, tone, description }) => ({
      key,
      label,
      icon: <Icon aria-hidden className={`h-3.5 w-3.5 ${iconClass}`} />,
      onClick: () =>
        ask({
          tone,
          icon: Icon,
          title: `${label} ${selectedIds.size} motivos`,
          description,
          confirmLabel: label,
          onConfirm: () => runBulk(key),
        }),
    }),
  );

  return { modal, setModal, busyId, bulkBusy, dialog, bulkActions, askToggleActive, askDelete };
}
