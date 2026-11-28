import { Building, CornerDownRight, Lock, Pencil, Power, Shield, Trash2, UserCheck, Users, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CardCheckbox } from "../../../components/phone-list/PhoneCatalogCard";
import { Badge } from "../../../components/ui/Badge";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { DepartmentResponse } from "../../../types/api";
import { MetaPill } from "../../tickets/list/TicketCardCompact";

interface DepartmentCardProps {
  department: DepartmentResponse;
  /** 0 for a top-level department, 1 for its children, and so on. */
  depth: number;
  /** Name of the parent when it is known; a child whose parent is off this page still shows its depth. */
  parentName: string | null;
  /** Without settings.write the card has no checkbox and no actions. */
  canWrite: boolean;
  checked: boolean;
  /** A row action is in flight: the card dims and ignores taps. */
  busy: boolean;
  onToggleSelect: (id: number) => void;
  onEdit: (department: DepartmentResponse) => void;
  onToggle: (department: DepartmentResponse) => void;
  onDelete: (department: DepartmentResponse) => void;
}

/** Lets a pill shrink to the card width so a long name truncates instead of pushing the page sideways. */
function PillFit({ children }: { children: ReactNode }) {
  return <span className="flex min-w-0 max-w-full">{children}</span>;
}

/** 44 px card action: big enough for a thumb, never hover-only. */
function DepartmentCardAction({
  label,
  icon: Icon,
  onClick,
  disabled,
  danger = false,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] active:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? "text-brand-red" : "text-zinc-600"
      }`}
    >
      <Icon className="size-[18px]" />
    </button>
  );
}

/**
 * Phone department card: name and status, where it hangs in the tree, sede, type, manager and default role.
 * The hierarchy reads through a depth marker (one tick per level) and the parent's name, never through
 * left padding that would eat a 360 px row.
 */
export function DepartmentCard({
  department: d,
  depth,
  parentName,
  canWrite,
  checked,
  busy,
  onToggleSelect,
  onEdit,
  onToggle,
  onDelete,
}: DepartmentCardProps) {
  const ownStaff = d.staffCount ?? 0;

  return (
    <article
      data-checked={checked || undefined}
      aria-busy={busy || undefined}
      className={`relative flex min-w-0 flex-col rounded-card border bg-white p-3.5 transition-[border-color,box-shadow,opacity] duration-200 ${
        checked ? "border-brand-red/45 shadow-card ring-2 ring-brand-red/12" : "border-line shadow-card"
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
    >
      <header className="flex items-start gap-3">
        {canWrite && (
          <CardCheckbox checked={checked} label={`Seleccionar ${d.name}`} onToggle={() => onToggleSelect(d.id)} />
        )}
        <div className="min-w-0 flex-1">
          {depth > 0 && (
            <p className="mb-1 flex min-w-0 items-center gap-1.5 text-[12px] leading-4 text-subtle">
              <span aria-hidden className="flex shrink-0 items-center gap-[3px]">
                {Array.from({ length: Math.min(depth, 4) }, (_, level) => (
                  <span key={level} className="h-3 w-[3px] rounded-full bg-zinc-300" />
                ))}
              </span>
              <CornerDownRight aria-hidden className="size-3.5 shrink-0 text-faint" />
              <span className="min-w-0 truncate">
                {parentName ? `Dentro de ${parentName}` : `Subdepartamento · nivel ${depth + 1}`}
              </span>
            </p>
          )}
          <h3 title={d.name} className="break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
            {d.name}
          </h3>
        </div>
        <span className="mt-[3px] shrink-0">
          <StatusDot active={d.isActive} />
        </span>
      </header>

      <div className={`mt-2.5 flex flex-wrap gap-1.5 ${canWrite ? "pl-9" : ""}`}>
        {d.type === "Privado" ? (
          <Badge tone="slate" className="gap-1">
            <Lock aria-hidden className="h-2.5 w-2.5" />
            Privado
          </Badge>
        ) : (
          <Badge tone="neutral" className="gap-1">
            <Users aria-hidden className="h-2.5 w-2.5" />
            Público
          </Badge>
        )}
        <PillFit>
          <MetaPill tone="none" title="Sede">
            <Building aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
            {d.sedeName ? (
              <span className="truncate font-medium text-ink">{d.sedeName}</span>
            ) : (
              <span className="truncate text-faint">Sin sede</span>
            )}
          </MetaPill>
        </PillFit>
        <PillFit>
          <MetaPill tone="none" title="Administrador">
            <UserCheck
              aria-hidden
              className={`size-3.5 shrink-0 ${d.managerName ? "text-emerald-600" : "text-faint"}`}
              strokeWidth={2.25}
            />
            {d.managerName ? (
              <span className="truncate font-medium text-ink">{d.managerName}</span>
            ) : (
              <span className="truncate text-faint">Sin administrador</span>
            )}
          </MetaPill>
        </PillFit>
        <PillFit>
          <MetaPill tone="none" title="Rol por defecto">
            <Shield aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
            {d.defaultRoleName ? (
              <span className="truncate text-zinc-700">{d.defaultRoleName}</span>
            ) : (
              <span className="truncate text-faint">Sin rol</span>
            )}
          </MetaPill>
        </PillFit>
      </div>

      {canWrite && (
        <footer className="mt-3 flex items-center justify-end gap-1.5 border-t border-line-soft pt-2.5">
          <DepartmentCardAction label={`Editar ${d.name}`} icon={Pencil} onClick={() => onEdit(d)} disabled={busy} />
          <DepartmentCardAction
            label={d.isActive ? `Desactivar ${d.name}` : `Reactivar ${d.name}`}
            icon={Power}
            onClick={() => onToggle(d)}
            disabled={busy}
          />
          {/* Same rule as the table: a department with its own staff cannot be deleted. */}
          {ownStaff === 0 && (
            <DepartmentCardAction
              label={`Eliminar ${d.name}`}
              icon={Trash2}
              onClick={() => onDelete(d)}
              disabled={busy}
              danger
            />
          )}
        </footer>
      )}
    </article>
  );
}
