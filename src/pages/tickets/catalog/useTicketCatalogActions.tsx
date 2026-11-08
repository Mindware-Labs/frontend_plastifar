import { Ban, CheckCircle2, Trash2, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../../api/client";
import type { ConfirmTone } from "../../../components/ui/ConfirmDialog";
import type { TableSelectionAction } from "../../../components/ui/TableSelectionBar";
import { useCatalogActions } from "../../../hooks/useCatalogActions";
import { useActionErrorReceipt } from "../../../hooks/useNoticeReceipts";
import { bulkDeleteShortfall, type CatalogBulkAction } from "./catalogModel";

interface CatalogItem {
  id: number;
  name: string;
  isActive: boolean;
  ticketCount: number;
}

interface CatalogApi {
  bulk: (input: { ids: number[]; action: CatalogBulkAction }) => Promise<{ updatedCount: number; totalRequested: number }>;
  setActive: (id: number, isActive: boolean) => Promise<unknown>;
  remove: (id: number) => Promise<unknown>;
}

/** Lo que cambia de un catálogo a otro en las confirmaciones. */
export interface CatalogCopy {
  singular: string;
  plural: string;
  /** Explicación al reactivar en lote, p. ej. «Volverán a ofrecerse al crear o clasificar tickets.». */
  reactivated: string;
  /** Cuándo deja de ofrecerse uno desactivado, p. ej. «al crear tickets». */
  offeredWhen: string;
}

interface UseTicketCatalogActionsOptions {
  api: CatalogApi;
  copy: CatalogCopy;
  /** Clave del aviso de error, distinta por catálogo. */
  receiptKey: string;
  selectedIds: ReadonlySet<number>;
  clearSelection: () => void;
  refresh: () => void;
}

/** Alta, edición y acciones por fila o en lote sobre un catálogo de tickets; los fallos salen como aviso. */
export function useTicketCatalogActions<T extends CatalogItem>({
  api,
  copy,
  receiptKey,
  selectedIds,
  clearSelection,
  refresh,
}: UseTicketCatalogActionsOptions) {
  const { modal, setModal, busyId, setBusyId, ask, dialog } = useCatalogActions<T>();
  const [actionError, setActionError] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  useActionErrorReceipt(actionError, receiptKey);

  async function runBulk(action: CatalogBulkAction) {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    setActionError(null);
    try {
      const result = await api.bulk({ ids: Array.from(selectedIds), action });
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
  function askToggleActive(item: T) {
    if (item.isActive) {
      ask({
        tone: "warn",
        icon: Ban,
        title: `Desactivar ${copy.singular}`,
        description: (
          <>
            <strong className="font-semibold text-ink">{item.name}</strong> dejará de ofrecerse {copy.offeredWhen}. Los{" "}
            {item.ticketCount} que ya lo usan lo conservan.
          </>
        ),
        confirmLabel: "Desactivar",
        onConfirm: () => run(item.id, () => api.setActive(item.id, false)),
      });
      return;
    }

    void run(item.id, () => api.setActive(item.id, true));
  }

  function askDelete(item: T) {
    ask({
      tone: "danger",
      icon: Trash2,
      title: `Eliminar ${copy.singular}`,
      description: (
        <>
          Se eliminará <strong className="font-semibold text-ink">{item.name}</strong> del catálogo. Si algún ticket lo
          usa, el borrado se rechaza y tendrás que desactivarlo.
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: () => run(item.id, () => api.remove(item.id)),
    });
  }

  const bulkOptions: {
    key: CatalogBulkAction;
    label: string;
    icon: LucideIcon;
    iconClass: string;
    tone: ConfirmTone;
    description: string;
  }[] = [
    { key: "activate", label: "Activar", icon: CheckCircle2, iconClass: "text-emerald-600", tone: "warn", description: copy.reactivated },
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

  const bulkActions: TableSelectionAction[] = bulkOptions.map(({ key, label, icon: Icon, iconClass, tone, description }) => ({
    key,
    label,
    icon: <Icon aria-hidden className={`h-3.5 w-3.5 ${iconClass}`} />,
    onClick: () =>
      ask({
        tone,
        icon: Icon,
        title: `${label} ${selectedIds.size} ${copy.plural}`,
        description,
        confirmLabel: label,
        onConfirm: () => runBulk(key),
      }),
  }));

  return { modal, setModal, busyId, bulkBusy, dialog, bulkActions, askToggleActive, askDelete };
}
