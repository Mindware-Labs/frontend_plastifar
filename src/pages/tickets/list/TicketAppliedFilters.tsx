import { ListFilter, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useDisclosureMotion } from "../../../hooks/useDisclosureMotion";
import { createPortal } from "../../../lib/portal";
import type { TicketFilterOption } from "../TicketFilterDropdown";
import { CHANNEL_LABELS, FILTER_LABELS } from "./ticketListModel";
import type { TicketListCriteria } from "./useTicketListCriteria";

const PANEL_WIDTH = 260;
const VIEWPORT_GUTTER = 12;

interface TicketAppliedFiltersProps {
  criteria: TicketListCriteria;
  topicOptions: TicketFilterOption[];
  /** Nombre del responsable tomado de las filas, por si el enlace no lo trae. */
  rowStaffName?: string | null;
  phone: boolean;
}

interface AppliedFilter {
  name: string;
  value: string;
  remove: () => void;
}

/** Filtros puestos por un enlace: un botón con su número y un desplegable para quitarlos. */
export function TicketAppliedFilters({ criteria, topicOptions, rowStaffName, phone }: TicketAppliedFiltersProps) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState({ top: 0, left: 0, originX: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { mounted, exiting, ref: panelRef, snap } = useDisclosureMotion<HTMLDivElement>(open);
  const close = useCallback(
    (immediate = false) => {
      setOpen(false);
      if (immediate) snap();
    },
    [snap],
  );

  // Mismo cierre que los selectores de la barra: clic fuera, Escape, o si la página se mueve.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !panelRef.current?.contains(target)) close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      triggerRef.current?.focus();
    };
    const moved = (event: Event) => {
      if (event.target instanceof Node && panelRef.current?.contains(event.target)) return;
      close(true);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", moved, true);
    window.addEventListener("resize", moved);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", moved, true);
      window.removeEventListener("resize", moved);
    };
  }, [open, close, panelRef]);

  const toggle = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (open || !rect) return close();
    const left = Math.max(VIEWPORT_GUTTER, Math.min(rect.left, window.innerWidth - PANEL_WIDTH - VIEWPORT_GUTTER));
    setAnchor({ top: rect.bottom + 6, left, originX: rect.left + rect.width / 2 - left });
    setOpen(true);
  };
  const { linkFilter, linkTopicId, staff, channel, fromDate, includeHistory } = criteria;
  const topicName = topicOptions.find((option) => option.value === String(linkTopicId))?.label;

  const applied: AppliedFilter[] = [];
  if (linkFilter) applied.push({ name: "Estado", value: FILTER_LABELS[linkFilter], remove: criteria.removeLinkFilter });
  if (staff) applied.push({ name: "Responsable", value: staff.name ?? rowStaffName ?? "Seleccionado", remove: criteria.clearStaff });
  if (channel) applied.push({ name: "Canal", value: CHANNEL_LABELS[channel], remove: criteria.clearChannel });
  if (fromDate) applied.push({ name: "Desde", value: fromDate.split("-").reverse().join("/"), remove: criteria.clearFromDate });
  if (linkTopicId) {
    applied.push({ name: "Motivo", value: topicName ?? "Seleccionado", remove: () => criteria.setTopicId("todos") });
  }
  if (includeHistory) applied.push({ name: "Origen", value: "Actuales e histórico", remove: criteria.excludeHistory });

  // Sin filtros no hay botón, y el desplegable no debe quedar abierto para la próxima vez.
  if (applied.length === 0) {
    if (open) setOpen(false);
    return null;
  }

  const count = applied.length;
  const label = `Filtros aplicados (${count})`;
  const badge = (
    <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-red px-1 font-heading text-[10.5px] font-bold leading-none tabular-nums text-white">
      {count}
    </span>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={mounted ? panelId : undefined}
        title={label}
        className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-brand-red/30 bg-red-50/60 font-medium text-brand-red shadow-2xs outline-none transition-colors hover:border-brand-red/50 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.98] ${
          phone ? "relative size-10" : "h-8 gap-1.5 pl-2.5 pr-1.5 text-[12.5px]"
        }`}
      >
        <ListFilter aria-hidden className={phone ? "size-4" : "size-3.5"} />
        {!phone && <span>Aplicados</span>}
        {phone ? <span className="absolute -right-1 -top-1">{badge}</span> : badge}
      </button>

      {mounted &&
        createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="menu"
            data-dropdown-portal="true"
            aria-label="Filtros aplicados"
            aria-hidden={exiting}
            style={{
              position: "fixed",
              top: anchor.top,
              left: anchor.left,
              width: PANEL_WIDTH,
              transformOrigin: `${anchor.originX}px top`,
            }}
            className={`z-[85] flex flex-col gap-0.5 rounded-lg border border-zinc-200/90 bg-white/95 p-1 shadow-[0_10px_28px_-6px_rgba(0,0,0,0.12),0_2px_8px_-2px_rgba(0,0,0,0.04)] backdrop-blur-xs ${
              exiting ? "pointer-events-none" : ""
            }`}
          >
            <div data-motion-item className="select-none px-2.5 pb-1 pt-1.5 text-[11px] font-medium text-faint">
              Pulsa un filtro para quitarlo
            </div>
            {applied.map((filter) => (
              <button
                key={filter.name}
                data-motion-item
                type="button"
                role="menuitem"
                aria-label={`Quitar el filtro ${filter.name}: ${filter.value}`}
                onClick={() => {
                  filter.remove();
                  close();
                  triggerRef.current?.focus();
                }}
                className="group flex w-full cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] outline-none transition-colors duration-100 ease-out hover:bg-zinc-50 focus-visible:bg-zinc-100 active:bg-zinc-100/70 max-sm:py-2.5"
              >
                <span className="shrink-0 font-medium text-zinc-500">{filter.name}:</span>
                <span className="min-w-0 flex-1 truncate font-semibold text-zinc-900">{filter.value}</span>
                <X aria-hidden className="size-3.5 shrink-0 text-zinc-400 group-hover:text-brand-red" />
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
