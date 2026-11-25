import { Check, CornerUpLeft, MessagesSquare, Paperclip, Star } from "lucide-react";
import { useRef, type PointerEvent } from "react";
import { TicketChip } from "../../components/app/TicketChip";
import { Avatar, AvatarFallback } from "../../components/shadcn/avatar";
import { DELIVERY_LABELS, formatEmailListDate, initialsFromName } from "../../lib/format";
import type { EmailSummaryResponse } from "../../types/api";

interface PhoneMailRowProps {
  email: EmailSummaryResponse;
  starred?: boolean;
  starPending?: boolean;
  checked: boolean;
  /** Hay alguna fila marcada: tocar una fila la marca en vez de abrirla. */
  selecting: boolean;
  /** Enviados lista envíos sueltos: ahí no hay selección. */
  selectable: boolean;
  onOpen: () => void;
  onToggle: (shiftKey: boolean) => void;
  onToggleStar?: () => void;
}

/** Pulsar y mantener marca la fila; es el gesto de «mantén pulsado» de las apps de correo. */
const LONG_PRESS_MS = 450;
/** Si el dedo se desplaza más que esto, es un desplazamiento y no una pulsación larga. */
const MOVE_TOLERANCE_PX = 10;

/** Solo lo que no es normal: en cola o fallido. Lo entregado no necesita distintivo. */
const deliveryBadges: Record<string, string> = {
  Queued: "bg-amber-50 text-amber-800 border border-amber-200",
  Failed: "bg-red-50 text-brand-red border border-red-200",
  Bounced: "bg-red-50 text-brand-red border border-red-200",
};

/**
 * Fila de conversación para teléfono: avatar con la casilla de selección, remitente y hora, asunto, extracto y estrella.
 * Tocar abre la conversación; el avatar o mantener pulsado la marcan y sacan las acciones de la selección.
 */
export function PhoneMailRow({
  email,
  starred: starredProp,
  starPending = false,
  checked,
  selecting,
  selectable,
  onOpen,
  onToggle,
  onToggleStar,
}: PhoneMailRowProps) {
  const name = email.fromName ?? email.fromEmail;
  const starred = starredProp ?? email.starred;
  const delivery = email.deliveryStatus ? deliveryBadges[email.deliveryStatus] : undefined;
  const press = useRef<{ timer: number; x: number; y: number; fired: boolean } | null>(null);

  function cancelPress() {
    if (press.current) window.clearTimeout(press.current.timer);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!selectable || (event.pointerType === "mouse" && event.button !== 0)) return;
    cancelPress();
    const state = { timer: 0, x: event.clientX, y: event.clientY, fired: false };
    state.timer = window.setTimeout(() => {
      state.fired = true;
      navigator.vibrate?.(12);
      onToggle(false);
    }, LONG_PRESS_MS);
    press.current = state;
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = press.current;
    if (!state || state.fired) return;
    if (Math.hypot(event.clientX - state.x, event.clientY - state.y) > MOVE_TOLERANCE_PX) cancelPress();
  }

  function handleClick() {
    // El clic que sigue a una pulsación larga ya se atendió: no debe abrir la conversación.
    if (press.current?.fired) {
      press.current = null;
      return;
    }
    if (selecting && selectable) onToggle(false);
    else onOpen();
  }

  const hasMeta = email.messageCount > 1 || email.attachmentCount > 0 || email.ticketId || delivery;

  return (
    <div
      role="button"
      tabIndex={0}
      data-unread={email.unread}
      data-checked={checked}
      onClick={handleClick}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleClick();
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelPress}
      onPointerCancel={cancelPress}
      onPointerLeave={cancelPress}
      onContextMenu={selectable ? (event) => event.preventDefault() : undefined}
      className={`animate-plf-list-row-in relative flex cursor-pointer select-none gap-3 rounded-xl border px-3 py-3 text-left outline-none [-webkit-touch-callout:none] transition-[border-color,background-color,box-shadow] duration-300 ease-out focus-visible:ring-2 focus-visible:ring-brand-red/25 active:bg-zinc-50 ${
        checked
          ? "border-brand-red/45 bg-red-50/30 ring-2 ring-brand-red/12"
          : email.unread
            ? "border-line bg-white shadow-2xs"
            : "border-line/80 bg-white/70"
      }`}
    >
      {selectable ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={checked}
          aria-label={checked ? `Quitar de la selección: ${name}` : `Seleccionar: ${name}`}
          onClick={(event) => {
            event.stopPropagation();
            onToggle(false);
          }}
          className="-m-1 flex size-12 shrink-0 cursor-pointer items-start justify-center rounded-full pt-1 outline-none focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-95"
        >
          <PhoneAvatar name={name} email={email.fromEmail} checked={checked} />
        </button>
      ) : (
        <span className="flex size-10 shrink-0 items-start">
          <PhoneAvatar name={name} email={email.fromEmail} checked={false} />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {email.unread && (
            <span
              aria-label="Sin leer"
              className="size-2 shrink-0 rounded-full bg-brand-red shadow-[0_0_6px_rgba(228,0,43,0.5)]"
            />
          )}
          <span
            className={`min-w-0 flex-1 truncate text-[14px] ${
              email.unread ? "font-bold text-zinc-900" : "font-semibold text-zinc-800"
            }`}
          >
            {name}
          </span>
          <span className="shrink-0 text-[11.5px] font-medium tabular-nums text-zinc-400">
            {formatEmailListDate(email.createdAt)}
          </span>
        </div>

        <div className="mt-0.5 flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {email.answered && <CornerUpLeft aria-label="Respondido" className="size-3.5 shrink-0 text-emerald-600" />}
              <span
                className={`min-w-0 flex-1 truncate text-[13px] ${
                  email.unread ? "font-semibold text-zinc-800" : "font-medium text-zinc-600"
                }`}
              >
                {email.subject || "(sin asunto)"}
              </span>
            </div>
            <p className="mt-0.5 line-clamp-2 break-words text-[12.5px] leading-snug text-zinc-400">{email.preview}</p>
          </div>

          {onToggleStar && (
            <button
              type="button"
              aria-label={starred ? "Quitar de destacados" : "Destacar"}
              aria-pressed={starred}
              disabled={starPending}
              onClick={(event) => {
                event.stopPropagation();
                onToggleStar();
              }}
              className="-mr-2 -mt-1.5 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition-transform focus-visible:ring-2 focus-visible:ring-amber-400 active:scale-90"
            >
              <Star
                className={`size-5 transition-colors ${
                  starred ? "fill-amber-400 text-amber-500" : "text-zinc-300"
                }`}
              />
            </button>
          )}
        </div>

        {hasMeta && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {delivery && (
              <span
                className={`rounded-full px-1.5 py-px font-heading text-[9.5px] font-bold uppercase tracking-[0.06em] ${delivery}`}
              >
                {DELIVERY_LABELS[email.deliveryStatus ?? ""]}
              </span>
            )}
            {email.messageCount > 1 && (
              <span
                title={`${email.messageCount} correos en la conversación`}
                className="flex items-center gap-1 text-[11.5px] font-medium text-zinc-400"
              >
                <MessagesSquare className="size-3.5" />
                {email.messageCount}
              </span>
            )}
            {email.attachmentCount > 0 && (
              <span className="flex items-center gap-1 text-[11.5px] font-medium text-zinc-400">
                <Paperclip className="size-3.5" />
                {email.attachmentCount}
              </span>
            )}
            <TicketChip size="xs" ticketId={email.ticketId} />
          </div>
        )}

        {email.assignedStaffName && (
          <p
            className={`mt-1.5 flex items-center gap-1.5 text-[11.5px] font-medium ${
              email.assignedUnseen ? "font-semibold text-brand-red" : "text-zinc-400"
            }`}
          >
            {email.assignedUnseen && (
              <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-brand-red shadow-[0_0_6px_rgba(228,0,43,0.5)]" />
            )}
            <span className="truncate">
              {email.assignedUnseen ? "Te asignaron · " : "Atiende "}
              {email.assignedStaffName}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

/** Círculo con las iniciales; al marcarlo se funde con el visto rojo, sin saltos. */
function PhoneAvatar({ name, email, checked }: { name: string; email: string; checked: boolean }) {
  return (
    <span className="relative flex size-10 shrink-0">
      <Avatar
        className={`absolute inset-0 size-10 transition-[opacity,transform] duration-300 ease-out ${
          checked ? "scale-75 opacity-0" : "scale-100 opacity-100"
        }`}
      >
        <AvatarFallback className="bg-zinc-100 text-[13px] font-semibold text-zinc-600">
          {initialsFromName(name, email)}
        </AvatarFallback>
      </Avatar>
      <span
        aria-hidden
        className={`absolute inset-0 flex items-center justify-center rounded-full bg-brand-red text-white transition-[opacity,transform] duration-300 ease-out ${
          checked ? "scale-100 opacity-100" : "scale-75 opacity-0"
        }`}
      >
        <Check className="size-5" strokeWidth={3} />
      </span>
    </span>
  );
}
