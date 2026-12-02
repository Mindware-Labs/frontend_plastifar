import { ChevronDown, StickyNote } from "lucide-react";
import type { Ref } from "react";
import { noteLinksPreview } from "../../../lib/noteLinks";
import type { EmailNoteResponse } from "../../../types/api";
import { formatNoteTime } from "./conversationNotesModel";

interface NotesStackCardProps {
  ref: Ref<HTMLButtonElement>;
  latestNote: EmailNoteResponse;
  count: number;
  open: boolean;
  onToggle: () => void;
}

/** Tarjeta sobre la fecha con la nota más reciente; las capas de atrás indican que hay varias. */
export function NotesStackCard({ ref, latestNote, count, open, onToggle }: NotesStackCardProps) {
  return (
    <div className="group/note relative">
      {count >= 2 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1 -right-1 -z-10 h-full w-full rounded-lg
              border border-amber-200/80 bg-amber-50/50 shadow-2xs
              transition-all duration-200 group-hover/note:-bottom-1.5 group-hover/note:-right-1.5"
        />
      )}
      {count >= 3 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-2 -right-2 -z-20 h-full w-full rounded-lg
              border border-amber-200/50 bg-amber-50/30
              transition-all duration-200 group-hover/note:-bottom-2.5 group-hover/note:-right-2.5"
        />
      )}

      <button
        ref={ref}
        type="button"
        onClick={onToggle}
        data-open={open}
        className="group/btn flex max-w-[280px] sm:max-w-[340px] md:max-w-[390px] items-center gap-2.5 rounded-lg max-sm:w-full max-sm:max-w-none max-sm:gap-3 max-sm:px-3 max-sm:py-2.5
            border border-amber-200/90 bg-amber-50/70 px-2.5 py-1.5 text-left outline-none
            shadow-2xs transition-all duration-150 cursor-pointer
            hover:border-amber-300 hover:bg-amber-100/60 active:scale-[0.99]
            focus-visible:border-amber-400 focus-visible:ring-2 focus-visible:ring-amber-400/20
            data-[open=true]:border-amber-300 data-[open=true]:bg-amber-100/70 data-[open=true]:shadow-xs"
        title={count > 1 ? `${count} notas internas · Clic para desplegar todas` : "Nota interna · Clic para ver detalles"}
      >
        <div className="flex size-5.5 shrink-0 items-center justify-center rounded-md bg-amber-100/90 text-amber-700 shadow-2xs max-sm:size-8 max-sm:rounded-lg">
          <StickyNote className="h-3 w-3 max-sm:size-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10.5px] max-sm:text-[11.5px]">
            <span className="truncate font-semibold text-amber-950">{latestNote.authorName}</span>
            <span className="shrink-0 text-amber-300">·</span>
            <span className="shrink-0 font-medium text-amber-800/80">{formatNoteTime(latestNote.createdAt)}</span>
          </div>
          <p className="truncate text-[11.5px] leading-snug text-amber-950/90 font-normal max-sm:text-[13.5px]">{noteLinksPreview(latestNote.body)}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {count > 1 && (
            <span className="inline-flex shrink-0 items-center rounded-md bg-amber-200/90 px-1.5 py-0.5 font-heading text-[9.5px] font-bold tabular-nums text-amber-950 shadow-2xs">
              {count}
            </span>
          )}
          <ChevronDown
            className={`h-3 w-3 shrink-0 text-amber-600 transition-transform duration-280 ease-plf-spring motion-reduce:transition-none group-hover/btn:text-amber-800 ${
              open ? "rotate-180 text-amber-800" : ""
            }`}
          />
        </div>
      </button>
    </div>
  );
}
