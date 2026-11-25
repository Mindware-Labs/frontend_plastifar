import { HeaderTag, type HeaderTagTone } from "../../../components/ui/HeaderTag";
import type { EmailListResponse } from "../../../types/api";
import { PRIMARY_FILTERS, SECONDARY_FILTERS, type TicketFilter } from "./inboxModel";

interface PhoneInboxTabsProps {
  ticketFilter: TicketFilter;
  onSelect: (filter: TicketFilter) => void;
  counts: EmailListResponse["counts"] | undefined;
  /** Conversaciones que te asignaron y aún no viste: pone un punto en «Míos». */
  assignedUnseen: number | undefined;
}

const TONES: Record<TicketFilter, { tone: HeaderTagTone; dot: boolean }> = {
  todos: { tone: "neutral", dot: false },
  "sin-responder": { tone: "red", dot: true },
  "sin-ticket": { tone: "neutral", dot: false },
  mios: { tone: "blue", dot: true },
};

/** Vistas de la carpeta como etiquetas altas para el dedo; en escritorio son las pestañas y el menú «Más». */
export function PhoneInboxTabs({ ticketFilter, onSelect, counts, assignedUnseen }: PhoneInboxTabsProps) {
  return (
    <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3">
      {[...PRIMARY_FILTERS, ...SECONDARY_FILTERS].map(({ key, label, countKey }) => (
        <HeaderTag
          key={key}
          label={label}
          count={counts?.[countKey] ?? 0}
          active={ticketFilter === key}
          onClick={() => onSelect(key)}
          tone={TONES[key].tone}
          dot={TONES[key].dot}
          dotPulse={key === "mios" && Boolean(assignedUnseen)}
          title={key === "sin-responder" ? "Correos pendientes de responder" : `Ver ${label.toLowerCase()}`}
          className="!h-8 shrink-0 !px-3 !text-[12.5px]"
        />
      ))}
    </div>
  );
}
