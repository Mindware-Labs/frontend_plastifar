import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { ticketsApi } from "../../api/tickets";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import type { TicketListItemResponse } from "../../types/api";
import { SearchInput } from "../ui/SearchInput";

export interface PickedTicket {
  id: number;
  number: string;
  subject: string;
}

interface TicketPickerProps {
  value: PickedTicket | null;
  onChange: (ticket: PickedTicket | null) => void;
}

/** Busca un ticket por número o asunto y deja elegido uno. */
export function TicketPicker({ value, onChange }: TicketPickerProps) {
  const [search, setSearch] = useState("");
  const term = useDebouncedValue(search).trim();
  const [found, setFound] = useState<{ term: string; items: TicketListItemResponse[] } | null>(null);

  useEffect(() => {
    if (term.length < 2) return;
    let active = true;
    ticketsApi
      .list({ page: 1, pageSize: 6, search: term })
      .then((data) => active && setFound({ term, items: data.items }))
      .catch(() => active && setFound({ term, items: [] }));
    return () => {
      active = false;
    };
  }, [term]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-edge border border-line bg-white px-3 py-2">
        <p className="min-w-0 text-[12.5px] text-ink">
          <span className="font-semibold tabular-nums">{value.number}</span>
          <span className="ml-2 break-words text-subtle">{value.subject}</span>
        </p>
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Quitar el ticket"
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-edge text-subtle hover:bg-fill hover:text-ink sm:size-7"
        >
          <X className="size-3.5" />
        </button>
      </div>
    );
  }

  const results = term.length >= 2 && found?.term === term ? found.items : null;

  return (
    <div className="space-y-1.5">
      <SearchInput value={search} onChange={setSearch} placeholder="Buscar por número o asunto…" />
      {results && (
        <ul className="max-h-44 divide-y divide-line-soft overflow-y-auto rounded-edge border border-line bg-white">
          {results.length === 0 && <li className="px-3 py-2 text-[12px] text-subtle">Ningún ticket coincide.</li>}
          {results.map((ticket) => (
            <li key={ticket.id}>
              <button
                type="button"
                onClick={() => onChange({ id: ticket.id, number: ticket.number, subject: ticket.subject })}
                className="w-full cursor-pointer px-3 py-2 text-left text-[12.5px] hover:bg-fill"
              >
                <span className="font-semibold tabular-nums text-ink">{ticket.number}</span>
                <span className="ml-2 break-words text-subtle">{ticket.subject}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
