import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { StatusTagSummary, type StatusTag } from "../../../components/app/StatusTagSummary";
import { Button } from "../../../components/ui/Button";
import type { RoleListResponse } from "../../../types/api";
import type { FilterKey } from "./roleListModel";

interface RolesSummaryProps {
  counts: RoleListResponse["counts"] | undefined;
  filter: FilterKey;
  onFilter: (filter: FilterKey) => void;
  /** Tall, finger-sized tags for the phone list. */
  touch?: boolean;
}

/** Role totals by status and kind; each tag filters the list. */
export function RolesSummary({ counts, filter, onFilter, touch = false }: RolesSummaryProps) {
  const tags: StatusTag<FilterKey>[] | null = counts
    ? [
        {
          key: "todos",
          label: counts.all === 1 ? "rol" : "roles",
          count: counts.all,
          tone: "neutral",
          title: "Mostrar todos los roles",
        },
        {
          key: "activos",
          label: counts.active === 1 ? "activo" : "activos",
          count: counts.active,
          tone: "emerald",
          dot: true,
          title: "Filtrar por roles activos",
        },
        {
          key: "sistema",
          label: "del sistema",
          count: counts.system,
          tone: "blue",
          dot: true,
          title: "Filtrar por roles del sistema",
        },
        {
          key: "personalizados",
          label: "personalizados",
          count: counts.custom,
          tone: "amber",
          dot: true,
          title: "Filtrar por roles personalizados",
        },
      ]
    : null;

  return (
    <StatusTagSummary
      tags={tags}
      active={filter}
      onSelect={onFilter}
      loadingLabel="Cargando los roles del sistema…"
      touch={touch}
    />
  );
}

/** Badge shown outside the parent region: roles are managed by RD and only consulted here. */
export function ManagedByParentBadge() {
  return (
    <span
      className="rounded-md border border-zinc-200 px-2 py-1 text-[12px] text-faint"
      title="Los roles y permisos los administra República Dominicana; aquí puedes consultarlos."
    >
      Administrado por RD
    </span>
  );
}

interface RolesHeaderProps {
  /** Omitted on phones: the summary moves below the header, into the list shell. */
  summary?: ReactNode;
  /** Omitted on phones: the view switcher becomes a full-width rail of its own. */
  tabSwitcher?: ReactNode;
  isAdmin: boolean;
  /** Fuera de la región madre: se muestra que los roles los administra RD. */
  managedByParent?: boolean;
  /** On phones creation lives in the controls row. */
  phone?: boolean;
  onNewRole: () => void;
}

export function RolesHeader({ summary, tabSwitcher, isAdmin, managedByParent, phone = false, onNewRole }: RolesHeaderProps) {
  return (
    <ModuleHeader
      title="Roles y permisos"
      summary={summary}
      action={
        <div className="flex items-center gap-2">
          {tabSwitcher}
          {managedByParent && <ManagedByParentBadge />}
          {isAdmin && !phone && (
            <Button size="sm" onClick={onNewRole}>
              <Plus className="h-[15px] w-[15px]" />
              Nuevo rol
            </Button>
          )}
        </div>
      }
    />
  );
}
