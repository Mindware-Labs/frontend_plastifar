import { Check, Copy, Lock } from "lucide-react";
import { useState } from "react";
import type { TicketListItemResponse } from "../../../../types/api";

/** Mismas props que TicketCard: una propuesta debe poder sustituirla sin tocar la cuadrícula. */
export interface TicketCardVariantProps {
  ticket: TicketListItemResponse;
  checked: boolean;
  department: string | null;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
}

export function CopyCodeButton({ number }: { number: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={copied ? "Código copiado" : `Copiar código ${number}`}
      aria-label={`Copiar código ${number}`}
      onClick={(event) => {
        event.stopPropagation();
        void navigator.clipboard.writeText(number);
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      }}
      className="inline-flex size-5 shrink-0 items-center justify-center rounded text-faint opacity-0 transition-opacity hover:bg-canvas hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
    >
      {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
    </button>
  );
}

export function ReadOnlyMark() {
  return (
    <span title="Solo lectura" className="inline-flex items-center text-faint" aria-label="Ticket de solo lectura">
      <Lock className="size-3" />
    </span>
  );
}
