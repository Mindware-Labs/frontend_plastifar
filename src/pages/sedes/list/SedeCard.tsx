import { Building, Building2, MapPin, Pencil, Power, Trash2, type LucideIcon } from "lucide-react";
import { CardCheckbox } from "../../../components/phone-list/PhoneCatalogCard";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { Sede } from "../../../types/sedes";
import { MetaPill } from "../../tickets/list/TicketCardCompact";

interface SedeCardProps {
  sede: Sede;
  /** Without settings.write the card has no checkbox and no actions. */
  canWrite: boolean;
  checked: boolean;
  /** A row or bulk action is in flight: the card dims and ignores taps. */
  busy: boolean;
  onToggleSelect: (id: number) => void;
  onEdit: (sede: Sede) => void;
  onToggle: (sede: Sede) => void;
  onDelete: (sede: Sede) => void;
}

/** 44 px card action: big enough for a thumb, never hover-only. */
function SedeCardAction({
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

/** Phone sede card: name and status, address and linked departments, actions within thumb reach. */
export function SedeCard({ sede, canWrite, checked, busy, onToggleSelect, onEdit, onToggle, onDelete }: SedeCardProps) {
  const departments = `${sede.departmentCount} ${sede.departmentCount === 1 ? "departamento" : "departamentos"}`;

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
          <CardCheckbox checked={checked} label={`Seleccionar ${sede.name}`} onToggle={() => onToggleSelect(sede.id)} />
        )}
        <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-line bg-zinc-50 text-subtle">
          <Building aria-hidden className="size-3.5" />
        </div>
        <h3
          title={sede.name}
          className="mt-[3px] min-w-0 flex-1 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink"
        >
          {sede.name}
        </h3>
        <span className="mt-[3px] shrink-0">
          <StatusDot active={sede.isActive} />
        </span>
      </header>

      <div className="mt-2 flex min-w-0 items-start gap-1.5 text-[12.5px] leading-snug">
        <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0 text-faint" />
        {sede.address ? (
          <span className="min-w-0 break-words text-zinc-700">{sede.address}</span>
        ) : (
          <span className="text-faint">Sin dirección registrada</span>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <MetaPill tone="none" title="Departamentos asociados a esta sede">
          <Building2 aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className="truncate font-semibold tabular-nums text-ink">{departments}</span>
        </MetaPill>
      </div>

      {canWrite && (
        <footer className="mt-3 flex items-center justify-end gap-1.5 border-t border-line-soft pt-2.5">
          <SedeCardAction label={`Editar ${sede.name}`} icon={Pencil} onClick={() => onEdit(sede)} disabled={busy} />
          <SedeCardAction
            label={sede.isActive ? `Desactivar ${sede.name}` : `Reactivar ${sede.name}`}
            icon={Power}
            onClick={() => onToggle(sede)}
            disabled={busy}
          />
          {/* Same rule as the table: a sede still holding departments cannot be deleted. */}
          {sede.departmentCount === 0 && (
            <SedeCardAction
              label={`Eliminar ${sede.name}`}
              icon={Trash2}
              onClick={() => onDelete(sede)}
              disabled={busy}
              danger
            />
          )}
        </footer>
      )}
    </article>
  );
}
