import { Plus } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { Button } from "../../../components/ui/Button";
import { HeaderTag } from "../../../components/ui/HeaderTag";
import type { DepartmentListResponse } from "../../../types/api";
import type { ChipKey, TypeKey } from "./departmentListModel";

interface DepartmentsSummaryProps {
  counts: DepartmentListResponse["counts"] | undefined;
  chip: ChipKey;
  typeChip: TypeKey;
  onSetChip: (chip: ChipKey) => void;
  onSetTypeChip: (typeChip: TypeKey) => void;
  /** Tall, finger-sized tags that wrap without separators (phone list). */
  touch?: boolean;
}

/** Totals by status and type; each tag filters. Status and type are two axes, so two tags can be active at once. */
export function DepartmentsSummary({ counts, chip, typeChip, onSetChip, onSetTypeChip, touch = false }: DepartmentsSummaryProps) {
  if (!counts) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-faint">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
        Cargando departamentos…
      </span>
    );
  }

  const tagClass = touch ? "!h-8 !px-3 !text-[12.5px]" : "";
  const tags = [
    <HeaderTag
      key="todos"
      label={counts.all === 1 ? "departamento" : "departamentos"}
      count={counts.all}
      active={chip === "todos" && typeChip === "todos"}
      onClick={() => {
        onSetChip("todos");
        onSetTypeChip("todos");
      }}
      tone="neutral"
      title="Mostrar todos los departamentos"
      className={tagClass}
    />,
    <HeaderTag
      key="activos"
      label={counts.active === 1 ? "activo" : "activos"}
      count={counts.active}
      active={chip === "activos"}
      onClick={() => onSetChip("activos")}
      tone="emerald"
      dot
      title="Filtrar por departamentos activos"
      className={tagClass}
    />,
    <HeaderTag
      key="inactivos"
      label={counts.inactive === 1 ? "inactivo" : "inactivos"}
      count={counts.inactive}
      active={chip === "inactivos"}
      onClick={() => onSetChip("inactivos")}
      tone="red"
      dot
      title="Filtrar por departamentos inactivos"
      className={tagClass}
    />,
    <HeaderTag
      key="publicos"
      label={counts.publicos === 1 ? "público" : "públicos"}
      count={counts.publicos}
      active={typeChip === "Publico"}
      onClick={() => onSetTypeChip(typeChip === "Publico" ? "todos" : "Publico")}
      tone="blue"
      dot
      title="Filtrar por departamentos públicos"
      className={tagClass}
    />,
    <HeaderTag
      key="privados"
      label={counts.privados === 1 ? "privado" : "privados"}
      count={counts.privados}
      active={typeChip === "Privado"}
      onClick={() => onSetTypeChip(typeChip === "Privado" ? "todos" : "Privado")}
      tone="amber"
      dot
      title="Filtrar por departamentos privados"
      className={tagClass}
    />,
  ];

  return (
    <div className={`flex flex-wrap items-center tabular-nums ${touch ? "gap-2" : "gap-1.5"}`}>
      {tags.map((tag, index) => (
        <Fragment key={tag.key}>
          {index > 0 && !touch && (
            <span aria-hidden className="text-zinc-300">
              ·
            </span>
          )}
          {tag}
        </Fragment>
      ))}
    </div>
  );
}

interface DepartmentsHeaderProps {
  /** Omitted on phones: the tags move below the header, into the list shell. */
  summary?: ReactNode;
  canWrite: boolean;
  newDisabled: boolean;
  /** On phones creation lives in the controls row. */
  phone?: boolean;
  onNew: () => void;
}

/** Title, totals (each filters) and the create action. */
export function DepartmentsHeader({ summary, canWrite, newDisabled, phone = false, onNew }: DepartmentsHeaderProps) {
  return (
    <ModuleHeader
      title="Departamentos"
      badge={summary}
      action={
        canWrite &&
        !phone && (
          <Button size="sm" onClick={onNew} disabled={newDisabled}>
            <Plus className="h-[15px] w-[15px]" />
            Nuevo departamento
          </Button>
        )
      }
    />
  );
}
