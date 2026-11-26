import { Plus } from "lucide-react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { Button } from "../../../components/ui/Button";
import { HeaderTag } from "../../../components/ui/HeaderTag";
import type { DepartmentListResponse } from "../../../types/api";
import type { ChipKey, TypeKey } from "./departmentListModel";

interface DepartmentsHeaderProps {
  counts: DepartmentListResponse["counts"] | undefined;
  chip: ChipKey;
  typeChip: TypeKey;
  onSetChip: (chip: ChipKey) => void;
  onSetTypeChip: (typeChip: TypeKey) => void;
  canWrite: boolean;
  newDisabled: boolean;
  onNew: () => void;
}

/** Totales por estado y tipo (cada uno filtra) y alta de departamento. */
export function DepartmentsHeader({
  counts,
  chip,
  typeChip,
  onSetChip,
  onSetTypeChip,
  canWrite,
  newDisabled,
  onNew,
}: DepartmentsHeaderProps) {
  return (
    <ModuleHeader
      title="Departamentos"
      badge={
        counts ? (
          <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
            <HeaderTag
              label={counts.all === 1 ? "departamento" : "departamentos"}
              count={counts.all}
              active={chip === "todos" && typeChip === "todos"}
              onClick={() => {
                onSetChip("todos");
                onSetTypeChip("todos");
              }}
              tone="neutral"
              title="Mostrar todos los departamentos"
            />
            <span aria-hidden className="text-zinc-300">·</span>
            <HeaderTag
              label={counts.active === 1 ? "activo" : "activos"}
              count={counts.active}
              active={chip === "activos"}
              onClick={() => onSetChip("activos")}
              tone="emerald"
              dot
              title="Filtrar por departamentos activos"
            />
            <span aria-hidden className="text-zinc-300">·</span>
            <HeaderTag
              label={counts.inactive === 1 ? "inactivo" : "inactivos"}
              count={counts.inactive}
              active={chip === "inactivos"}
              onClick={() => onSetChip("inactivos")}
              tone="red"
              dot
              title="Filtrar por departamentos inactivos"
            />
            <span aria-hidden className="text-zinc-300">·</span>
            <HeaderTag
              label={counts.publicos === 1 ? "público" : "públicos"}
              count={counts.publicos}
              active={typeChip === "Publico"}
              onClick={() => onSetTypeChip(typeChip === "Publico" ? "todos" : "Publico")}
              tone="blue"
              dot
              title="Filtrar por departamentos públicos"
            />
            <span aria-hidden className="text-zinc-300">·</span>
            <HeaderTag
              label={counts.privados === 1 ? "privado" : "privados"}
              count={counts.privados}
              active={typeChip === "Privado"}
              onClick={() => onSetTypeChip(typeChip === "Privado" ? "todos" : "Privado")}
              tone="amber"
              dot
              title="Filtrar por departamentos privados"
            />
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-faint">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
            Cargando departamentos…
          </span>
        )
      }
      action={
        canWrite && (
          <Button data-hotkey="create" size="sm" onClick={onNew} disabled={newDisabled}>
            <Plus className="h-[15px] w-[15px]" />
            Nuevo departamento
          </Button>
        )
      }
    />
  );
}
