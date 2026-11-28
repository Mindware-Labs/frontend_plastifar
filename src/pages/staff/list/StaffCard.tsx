import { Building2, LogOut, Pencil, Trash2, UserCheck, UserX, type LucideIcon } from "lucide-react";
import type { KeyboardEvent } from "react";
import { CardCheckbox } from "../../../components/phone-list/PhoneCatalogCard";
import { Avatar } from "../../../components/ui/Avatar";
import { Badge } from "../../../components/ui/Badge";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { StaffResponse } from "../../../types/api";
import { MetaPill } from "../../tickets/list/TicketCardCompact";
import { staffFullName } from "./staffListModel";

interface StaffCardProps {
  member: StaffResponse;
  /** Without admin rights the card has no checkbox and no actions. */
  isAdmin: boolean;
  /** Admin acting on someone else: own card can be edited but not selected, deactivated or deleted. */
  manageable: boolean;
  checked: boolean;
  /** A row action is in flight: the card dims and ignores taps. */
  busy: boolean;
  departmentName: string;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
  onEdit: (member: StaffResponse) => void;
  onRevokeSessions: (member: StaffResponse) => void;
  onDeactivate: (member: StaffResponse) => void;
  onActivate: (member: StaffResponse) => void;
  onDelete: (member: StaffResponse) => void;
}

/** 44 px card action: big enough for a thumb, never hover-only. */
function StaffCardAction({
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
      className={`inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] active:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? "text-brand-red" : "text-zinc-600"
      }`}
    >
      <Icon className="size-[18px]" />
    </button>
  );
}

/** Phone staff card: initials and name, email, department and role, status; the whole card opens the file. */
export function StaffCard({
  member,
  isAdmin,
  manageable,
  checked,
  busy,
  departmentName,
  onToggleSelect,
  onOpen,
  onEdit,
  onRevokeSessions,
  onDeactivate,
  onActivate,
  onDelete,
}: StaffCardProps) {
  const name = staffFullName(member);
  const open = () => onOpen(member.id);

  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={`Abrir la ficha de ${name}`}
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
        {/* The own card goes without a checkbox: a disabled one would only invite the question why. */}
        {isAdmin && manageable && (
          <CardCheckbox checked={checked} label={`Seleccionar a ${name}`} onToggle={() => onToggleSelect(member.id)} />
        )}
        <Avatar name={name} seed={member.id} size={34} />
        <div className="min-w-0 flex-1">
          <h3 title={name} className="break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
            {name}
          </h3>
          <p title={member.email} className="mt-0.5 break-all text-[12.5px] leading-snug text-brand-gray">
            {member.email}
          </p>
        </div>
        <span className="mt-[3px] shrink-0">
          <StatusDot active={member.isActive} />
        </span>
      </header>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <MetaPill tone="none" title={`Departamento: ${departmentName}`}>
          <Building2 aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className="truncate font-medium text-ink">{departmentName}</span>
        </MetaPill>
        {member.primaryRoleName ? <Badge>{member.primaryRoleName}</Badge> : <Badge tone="slate">Sin rol</Badge>}
        {member.isAdmin ? <Badge tone="red">Administrador</Badge> : null}
      </div>

      {isAdmin && (
        <footer className="mt-3 flex items-center justify-end gap-1.5 border-t border-line-soft pt-2.5">
          <StaffCardAction label={`Editar a ${name}`} icon={Pencil} onClick={() => onEdit(member)} disabled={busy} />
          {member.isActive && manageable && (
            <>
              <StaffCardAction
                label={`Cerrar las sesiones de ${name}`}
                icon={LogOut}
                onClick={() => onRevokeSessions(member)}
                disabled={busy}
              />
              <StaffCardAction
                label={`Desactivar a ${name}`}
                icon={UserX}
                onClick={() => onDeactivate(member)}
                disabled={busy}
                danger
              />
            </>
          )}
          {!member.isActive && manageable && (
            <StaffCardAction
              label={`Reactivar a ${name}`}
              icon={UserCheck}
              onClick={() => onActivate(member)}
              disabled={busy}
            />
          )}
          {manageable && (
            <StaffCardAction
              label={`Eliminar a ${name}`}
              icon={Trash2}
              onClick={() => onDelete(member)}
              disabled={busy}
              danger
            />
          )}
        </footer>
      )}
    </article>
  );
}
