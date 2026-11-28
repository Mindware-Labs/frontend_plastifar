import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { StatusTagSummary, type StatusTag } from "../../../components/app/StatusTagSummary";
import { Button } from "../../../components/ui/Button";
import type { StaffListResponse } from "../../../types/api";
import type { StaffFilterKey } from "./staffListModel";

interface StaffSummaryProps {
  counts: StaffListResponse["counts"] | undefined;
  filter: StaffFilterKey;
  onSelectFilter: (filter: StaffFilterKey) => void;
  /** Tall, finger-sized tags for the phone list. */
  touch?: boolean;
}

/** Staff totals by status and administrators; each tag filters by its status. */
export function StaffSummary({ counts, filter, onSelectFilter, touch = false }: StaffSummaryProps) {
  const tags: StatusTag<StaffFilterKey>[] | null = counts
    ? [
        {
          key: "todos",
          label: counts.all === 1 ? "colaborador" : "colaboradores",
          count: counts.all,
          tone: "neutral",
          title: "Mostrar todos los colaboradores",
        },
        {
          key: "activos",
          label: counts.active === 1 ? "activo" : "activos",
          count: counts.active,
          tone: "emerald",
          dot: true,
          title: "Filtrar por colaboradores activos",
        },
        {
          key: "inactivos",
          label: counts.inactive === 1 ? "inactivo" : "inactivos",
          count: counts.inactive,
          tone: "red",
          dot: true,
          title: "Filtrar por colaboradores inactivos",
        },
        {
          key: "administradores",
          label: "administradores",
          count: counts.admins,
          tone: "blue",
          dot: true,
          title: "Filtrar por colaboradores con permisos de administrador",
        },
      ]
    : null;

  return (
    <StatusTagSummary
      tags={tags}
      active={filter}
      onSelect={onSelectFilter}
      loadingLabel="Cargando el personal con acceso al sistema…"
      touch={touch}
    />
  );
}

interface StaffHeaderProps {
  /** Omitted on phones: the summary moves below the header, into the list shell. */
  summary?: ReactNode;
  canAdd: boolean;
  /** On phones creation lives in the controls row. */
  phone?: boolean;
  onAdd: () => void;
}

/** Title, staff totals and the add action. */
export function StaffHeader({ summary, canAdd, phone = false, onAdd }: StaffHeaderProps) {
  return (
    <ModuleHeader
      title="Personal"
      summary={summary}
      action={
        canAdd &&
        !phone && (
          <Button size="sm" onClick={onAdd}>
            <Plus className="h-[15px] w-[15px]" />
            Agregar personal
          </Button>
        )
      }
    />
  );
}
