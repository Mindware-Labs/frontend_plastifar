import { Check, Flag, Slash, Timer, UserCheck } from "lucide-react";
import { useMemo, useState } from "react";
import type { TableSelectionAction } from "../../../components/ui/TableSelectionBar";
import type { BulkModalMode } from "../bulk/bulkTaskModel";

/** Acciones en lote según permisos: editar habilita asignar, prioridad y estado; cerrar, completar y cancelar. */
export function useTaskBulkActions(canWrite: boolean, canClose: boolean) {
  const [bulkModal, setBulkModal] = useState<BulkModalMode | null>(null);

  const actions: TableSelectionAction[] = useMemo(() => {
    const list: TableSelectionAction[] = [];
    if (canWrite) {
      list.push(
        {
          key: "asignar",
          label: "Asignar",
          icon: <UserCheck className="h-3.5 w-3.5 text-zinc-600" />,
          onClick: () => setBulkModal("asignar"),
        },
        {
          key: "prioridad",
          label: "Prioridad",
          icon: <Flag className="h-3.5 w-3.5 text-zinc-600" />,
          onClick: () => setBulkModal("prioridad"),
        },
        {
          key: "estado",
          label: "Estado",
          icon: <Timer className="h-3.5 w-3.5 text-zinc-600" />,
          onClick: () => setBulkModal("estado"),
        },
      );
    }
    if (canClose) {
      list.push(
        {
          key: "completar",
          label: "Completar",
          icon: <Check className="h-3.5 w-3.5 text-emerald-600" />,
          onClick: () => setBulkModal("completar"),
        },
        {
          key: "cancelar",
          label: "Cancelar",
          icon: <Slash className="h-3.5 w-3.5 text-red-600" />,
          onClick: () => setBulkModal("cancelar"),
        },
      );
    }
    return list;
  }, [canWrite, canClose]);

  return { bulkModal, closeBulkModal: () => setBulkModal(null), actions };
}
