import { ArrowRight, ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import type { EventRow } from "./eventDetails";

/** Datos de una entrada: cada uno con su valor, o con el anterior tachado y el nuevo; si es plegable, nace oculta. */
export function EventRowList({ rows, collapsible = false }: { rows: EventRow[]; collapsible?: boolean }) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  if (rows.length === 0) return null;

  return (
    <>
      {collapsible && (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={listId}
          className="mt-2 inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[11.5px] text-zinc-600 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900"
        >
          {open ? "Ocultar detalles" : `Ver detalles (${rows.length})`}
          <ChevronDown aria-hidden className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      )}

      <dl
        id={listId}
        hidden={collapsible && !open}
        className="mt-2.5 divide-y divide-zinc-100 rounded-lg border border-zinc-200/80 bg-zinc-50/50"
      >
        {rows.map((row, index) => (
          <div key={`${row.label}-${index}`} className="px-2.5 py-1.5 text-[12px] leading-relaxed">
            <dt className="font-heading text-[11px] font-semibold text-zinc-500">{row.label}</dt>
            <dd className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 break-words text-zinc-800">
              {row.before !== undefined && (
                <>
                  <span className="min-w-0 break-words text-zinc-500 line-through decoration-zinc-400">{row.before}</span>
                  <ArrowRight aria-label="cambió a" className="size-3 shrink-0 text-zinc-400" />
                </>
              )}
              <span className="min-w-0 break-words font-medium">{row.after}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
