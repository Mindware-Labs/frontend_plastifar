import { Plus } from "lucide-react";
import { HeaderCounts } from "../../../components/app/HeaderCounts";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { Button } from "../../../components/ui/Button";
import { HeaderTag } from "../../../components/ui/HeaderTag";
import type { StaffListResponse } from "../../../types/api";
import type { StaffFilterKey } from "./staffListModel";

interface StaffHeaderProps {
  counts: StaffListResponse["counts"] | undefined;
  filter: StaffFilterKey;
  onSelectFilter: (filter: StaffFilterKey) => void;
  canAdd: boolean;
  onAdd: () => void;
}

/** Totales del personal por estado y administradores (cada uno filtra) y el alta. */
export function StaffHeader({ counts, filter, onSelectFilter, canAdd, onAdd }: StaffHeaderProps) {
  return (
    <ModuleHeader
      title="Personal"
      summary={
        <HeaderCounts counts={counts} loadingLabel="Cargando el personal con acceso al sistema…">
          {(counts) => (
            <>
              <HeaderTag
                label={counts.all === 1 ? "colaborador" : "colaboradores"}
                count={counts.all}
                active={filter === "todos"}
                onClick={() => onSelectFilter("todos")}
                tone="neutral"
                title="Mostrar todos los colaboradores"
              />
              <HeaderTag
                label={counts.active === 1 ? "activo" : "activos"}
                count={counts.active}
                active={filter === "activos"}
                onClick={() => onSelectFilter("activos")}
                tone="emerald"
                dot
                title="Filtrar por colaboradores activos"
              />
              <HeaderTag
                label={counts.inactive === 1 ? "inactivo" : "inactivos"}
                count={counts.inactive}
                active={filter === "inactivos"}
                onClick={() => onSelectFilter("inactivos")}
                tone="red"
                dot
                title="Filtrar por colaboradores inactivos"
              />
              <HeaderTag
                label="administradores"
                count={counts.admins}
                active={filter === "administradores"}
                onClick={() => onSelectFilter("administradores")}
                tone="blue"
                dot
                title="Filtrar por colaboradores con permisos de administrador"
              />
            </>
          )}
        </HeaderCounts>
      }
      action={
        canAdd && (
          <Button data-hotkey="create" size="sm" onClick={onAdd}>
            <Plus className="h-[15px] w-[15px]" />
            Agregar personal
          </Button>
        )
      }
    />
  );
}
