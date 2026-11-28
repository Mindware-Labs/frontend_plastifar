import { KeyRound, Lock, Pencil, Trash2 } from "lucide-react";
import type { KeyboardEvent } from "react";
import { PhoneCardAction } from "../../../components/phone-list/PhoneCardAction";
import { CardCheckbox } from "../../../components/phone-list/PhoneCatalogCard";
import { Badge } from "../../../components/ui/Badge";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { RoleResponse } from "../../../types/api";
import { MetaPill } from "../../tickets/list/TicketCardCompact";
import { permissionCountLabel } from "./roleListModel";

interface RoleCardProps {
  role: RoleResponse;
  /** Without admin rights the card has no checkbox and no actions; it still opens the permissions. */
  isAdmin: boolean;
  checked: boolean;
  /** A row or bulk action is in flight: the card dims and ignores taps. */
  busy: boolean;
  onToggleSelect: (id: number) => void;
  onOpenPermissions: (role: RoleResponse) => void;
  onEdit: (role: RoleResponse) => void;
  onDelete: (role: RoleResponse) => void;
}

/** Phone role card: name and status, kind and permission count; the whole card opens its permissions, like the table row. */
export function RoleCard({ role, isAdmin, checked, busy, onToggleSelect, onOpenPermissions, onEdit, onDelete }: RoleCardProps) {
  // System roles hold the base permissions: they are never selected, edited or deleted.
  const manageable = isAdmin && !role.isSystem;
  const open = () => onOpenPermissions(role);

  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={`Ver los permisos de ${role.name}`}
      onClick={open}
      onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      }}
      data-checked={checked || undefined}
      aria-busy={busy || undefined}
      className={`relative flex min-w-0 cursor-pointer flex-col rounded-card border bg-white p-3.5 outline-none transition-[border-color,box-shadow,opacity] duration-200 active:bg-zinc-50/60 ${
        checked
          ? "border-brand-red/45 shadow-card ring-2 ring-brand-red/12"
          : "border-line shadow-card focus-visible:ring-2 focus-visible:ring-brand-red/25"
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
    >
      <header className="flex items-start gap-3">
        {manageable && (
          <CardCheckbox checked={checked} label={`Seleccionar ${role.name}`} onToggle={() => onToggleSelect(role.id)} />
        )}
        <h3
          title={role.name}
          className="mt-[3px] min-w-0 flex-1 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink"
        >
          {role.name}
        </h3>
        <span className="mt-[3px] shrink-0">
          <StatusDot active={role.isActive} />
        </span>
      </header>

      <div className={`mt-2.5 flex flex-wrap gap-1.5 ${manageable ? "pl-9" : ""}`}>
        {role.isSystem ? <Badge tone="neutral">Sistema</Badge> : <Badge tone="green">Personalizado</Badge>}
        {role.isSystem ? (
          <MetaPill tone="none" title="Permisos protegidos del sistema">
            <Lock aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
            <span className="truncate font-medium text-ink">Catálogo completo</span>
          </MetaPill>
        ) : (
          <MetaPill tone="none" title="Permisos asignados a este rol">
            <KeyRound aria-hidden className="size-3.5 shrink-0 text-brand-red" strokeWidth={2.25} />
            <span className="truncate font-semibold tabular-nums text-ink">
              {permissionCountLabel(role.permissions.length)}
            </span>
          </MetaPill>
        )}
      </div>

      {manageable && (
        <footer className="mt-3 flex items-center justify-end gap-1.5 border-t border-line-soft pt-2.5">
          <PhoneCardAction
            label={`Editar datos de ${role.name}`}
            icon={Pencil}
            onClick={() => onEdit(role)}
            disabled={busy}
          />
          <PhoneCardAction
            label={`Eliminar ${role.name}`}
            icon={Trash2}
            onClick={() => onDelete(role)}
            disabled={busy}
            danger
          />
        </footer>
      )}
    </article>
  );
}
