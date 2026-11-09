import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { Button } from "../../../components/ui/Button";
import { HeaderTag } from "../../../components/ui/HeaderTag";
import type { RoleListResponse } from "../../../types/api";
import type { FilterKey } from "./roleListModel";

interface RolesHeaderProps {
  counts: RoleListResponse["counts"] | undefined;
  filter: FilterKey;
  onFilter: (filter: FilterKey) => void;
  tabSwitcher: ReactNode;
  isAdmin: boolean;
  onNewRole: () => void;
}

export function RolesHeader({ counts, filter, onFilter, tabSwitcher, isAdmin, onNewRole }: RolesHeaderProps) {
  return (
    <ModuleHeader
      title="Roles y permisos"
      summary={
        counts ? (
          <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
            <HeaderTag
              label={counts.all === 1 ? "rol" : "roles"}
              count={counts.all}
              active={filter === "todos"}
              onClick={() => onFilter("todos")}
              tone="neutral"
              title="Mostrar todos los roles"
            />
            <span aria-hidden className="text-zinc-300">
              ·
            </span>
            <HeaderTag
              label={counts.active === 1 ? "activo" : "activos"}
              count={counts.active}
              active={filter === "activos"}
              onClick={() => onFilter("activos")}
              tone="emerald"
              dot
              title="Filtrar por roles activos"
            />
            <span aria-hidden className="text-zinc-300">
              ·
            </span>
            <HeaderTag
              label="del sistema"
              count={counts.system}
              active={filter === "sistema"}
              onClick={() => onFilter("sistema")}
              tone="blue"
              dot
              title="Filtrar por roles del sistema"
            />
            <span aria-hidden className="text-zinc-300">
              ·
            </span>
            <HeaderTag
              label="personalizados"
              count={counts.custom}
              active={filter === "personalizados"}
              onClick={() => onFilter("personalizados")}
              tone="amber"
              dot
              title="Filtrar por roles personalizados"
            />
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-faint">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
            Cargando los roles del sistema…
          </span>
        )
      }
      action={
        <div className="flex items-center gap-2">
          {tabSwitcher}
          {isAdmin && (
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
