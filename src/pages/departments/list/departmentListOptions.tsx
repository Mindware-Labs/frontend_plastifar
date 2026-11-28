import { Ban, Building, CheckCircle2, Lock, Trash2, Users } from "lucide-react";
import type { FilterOption } from "../../../components/ui/FilterDropdown";
import type { TableSelectionAction } from "../../../components/ui/TableSelectionBar";

/** Type filter options, shared by the desktop toolbar and the phone filters sheet. */
export const DEPARTMENT_TYPE_OPTIONS: FilterOption[] = [
  { value: "todos", label: "Todos los tipos", icon: <Users className="h-4 w-4 text-faint" /> },
  { value: "Publico", label: "Públicos", icon: <Users className="h-4 w-4 text-blue-600" /> },
  { value: "Privado", label: "Privados", icon: <Lock className="h-4 w-4 text-amber-600" /> },
];

/** Bulk actions over the selected departments, shared by the desktop toolbar and the phone controls row. */
export function departmentBulkActions(handlers: {
  onActivate: () => void;
  onDeactivate: () => void;
  onSede: () => void;
  onDelete: () => void;
}): TableSelectionAction[] {
  return [
    {
      key: "activate",
      label: "Activar",
      icon: <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-emerald-600" />,
      onClick: handlers.onActivate,
    },
    {
      key: "deactivate",
      label: "Desactivar",
      icon: <Ban aria-hidden className="h-3.5 w-3.5 text-amber-600" />,
      onClick: handlers.onDeactivate,
    },
    {
      key: "sede",
      label: "Cambiar sede",
      icon: <Building aria-hidden className="h-3.5 w-3.5 text-faint" />,
      onClick: handlers.onSede,
    },
    {
      key: "delete",
      label: "Eliminar",
      icon: <Trash2 aria-hidden className="h-3.5 w-3.5 text-rose-600" />,
      onClick: handlers.onDelete,
    },
  ];
}
