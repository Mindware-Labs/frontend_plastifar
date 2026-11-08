import { Mail } from "lucide-react";
import type { ReactNode } from "react";

/** Divisor con título entre bloques del alta; a la derecha, una nota o una acción. */
export function CreateTicketDivider({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 first:border-0 first:pt-0">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <span className="shrink-0 font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-400 select-none">
          {title}
        </span>
        <div className="h-px flex-1 bg-zinc-100" />
      </div>
      {aside && <span className="text-[11px] text-zinc-400 shrink-0">{aside}</span>}
    </div>
  );
}

interface EmailReferenceBannerProps {
  direction: "inbound" | "outbound";
  senderName?: string;
  senderEmail?: string;
}

/** Correo del que nace el ticket: quién lo envió o, si salió de Plastifar, a quién iba. */
export function EmailReferenceBanner({ direction, senderName, senderEmail }: EmailReferenceBannerProps) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50/70 py-1.5 pl-2 pr-2.5 shadow-2xs">
      <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-md bg-brand-red/10 text-brand-red">
        <Mail className="size-3.5" strokeWidth={2.25} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="font-heading text-[8.5px] font-bold uppercase leading-none tracking-[0.08em] text-zinc-400">
          {direction === "outbound" ? "Correo enviado · referencia (Para)" : "Correo recibido · referencia (De)"}
        </span>
        <span className="truncate text-[12px] leading-none text-ink">
          {direction === "inbound" && senderName ? (
            <>
              <span className="font-semibold">{senderName}</span>
              {senderEmail && <span className="ml-1.5 font-mono text-[11px] text-subtle">{senderEmail}</span>}
            </>
          ) : (
            <span className="font-mono font-semibold">{senderEmail ?? "—"}</span>
          )}
        </span>
      </div>
      <span className="shrink-0 rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 font-heading text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
        Correo
      </span>
    </div>
  );
}
