import { Ban, Check, CheckCircle2, Pencil, Trash2, type LucideIcon } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { StatusDot } from "../ui/StatusDot";

interface PhoneCatalogCardProps {
  name: string;
  active: boolean;
  /** Solo un administrador ve la casilla y las acciones. */
  isAdmin: boolean;
  checked: boolean;
  /** Una acción sobre la fila está en curso: se atenúa y no admite toques. */
  busy: boolean;
  onToggleSelect: () => void;
  onEdit: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
  /** Línea tenue bajo el nombre: departamento, descripción… */
  subtitle?: ReactNode;
  /** Píldoras de dato: prioridad, formulario, tickets. */
  pills?: ReactNode;
  /** Pie a la izquierda: última actualización. */
  meta: ReactNode;
}

/** Botón de acción de una tarjeta: cuadrado de 36 px con borde, pensado para el dedo. */
export function CardAction({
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
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white shadow-2xs outline-none transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? "text-brand-red" : "text-zinc-600"
      }`}
    >
      <Icon className="size-4" />
    </button>
  );
}

/** Casilla de selección de una tarjeta: se ve de 24 px pero su zona táctil es de 40. */
export function CardCheckbox({ checked, label, onToggle }: { checked: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      className="-m-2 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-95"
    >
      <span
        aria-hidden
        className={`flex size-6 items-center justify-center rounded-[7px] border transition-colors ${
          checked ? "border-brand-red bg-brand-red text-white" : "border-zinc-300 bg-white text-transparent"
        }`}
      >
        <Check className="size-4" strokeWidth={2.75} />
      </span>
    </button>
  );
}

/** Tarjeta de un elemento de catálogo (motivo o veredicto) para teléfono: nombre y estado, datos y acciones al alcance del dedo. */
export function PhoneCatalogCard({
  name,
  active,
  isAdmin,
  checked,
  busy,
  onToggleSelect,
  onEdit,
  onToggleActive,
  onDelete,
  subtitle,
  pills,
  meta,
}: PhoneCatalogCardProps) {
  return (
    <article
      {...(isAdmin
        ? {
            tabIndex: 0,
            role: "button",
            "aria-label": `Editar ${name}`,
            onClick: onEdit,
            onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onEdit();
              }
            },
          }
        : {})}
      data-checked={checked || undefined}
      aria-busy={busy || undefined}
      className={`relative flex min-w-0 flex-col rounded-card border bg-white p-3.5 outline-none transition-[border-color,box-shadow,opacity] duration-200 ${
        checked
          ? "border-brand-red/45 shadow-card ring-2 ring-brand-red/12"
          : "border-line shadow-card focus-visible:ring-2 focus-visible:ring-brand-red/25"
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
    >
      <header className="flex items-start gap-3">
        {isAdmin && <CardCheckbox checked={checked} label={`Seleccionar ${name}`} onToggle={onToggleSelect} />}
        <h3
          title={name}
          className="mt-[3px] min-w-0 flex-1 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink"
        >
          {name}
        </h3>
        <span className="mt-[3px] shrink-0">
          <StatusDot active={active} />
        </span>
      </header>

      {(subtitle || pills) && (
        <div className={isAdmin ? "pl-9" : ""}>
          {subtitle && <p className="mt-1.5 break-words text-[12.5px] leading-snug text-subtle">{subtitle}</p>}
          {pills && <div className="mt-2.5 flex flex-wrap gap-1.5">{pills}</div>}
        </div>
      )}

      <footer className="mt-3 flex items-center justify-between gap-3 border-t border-line-soft pt-2.5">
        <div className="min-w-0 flex-1 text-[11.5px] leading-4 text-subtle">{meta}</div>
        {isAdmin && (
          <div className="flex shrink-0 items-center gap-1.5">
            <CardAction label={`Editar ${name}`} icon={Pencil} onClick={onEdit} disabled={busy} />
            <CardAction
              label={active ? `Desactivar ${name}` : `Activar ${name}`}
              icon={active ? Ban : CheckCircle2}
              onClick={onToggleActive}
              disabled={busy}
            />
            <CardAction label={`Eliminar ${name}`} icon={Trash2} onClick={onDelete} disabled={busy} danger />
          </div>
        )}
      </footer>
    </article>
  );
}
