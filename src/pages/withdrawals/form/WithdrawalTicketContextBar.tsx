/** Barra de dos mitades con el código del caso y la empresa de la solicitud. */
export function WithdrawalTicketContextBar({
  codeLabel = "Ticket",
  ticketNumber,
  companyName,
}: {
  codeLabel?: string;
  ticketNumber: string;
  companyName: string;
}) {
  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-zinc-200/90 bg-zinc-50/70 sm:grid-cols-2 sm:divide-x sm:divide-zinc-200/90">
      <div className="flex min-h-[3.25rem] min-w-0 flex-col justify-center gap-0.5 border-b border-zinc-200/90 px-4 py-3 sm:border-b-0">
        <span className="font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint">{codeLabel}</span>
        <span className="truncate font-mono text-[13px] font-semibold leading-snug text-zinc-900" title={ticketNumber}>
          {ticketNumber}
        </span>
      </div>
      <div className="flex min-h-[3.25rem] min-w-0 flex-col justify-center gap-0.5 px-4 py-3">
        <span className="font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint">Nombre empresa</span>
        <span className="truncate text-[13px] font-semibold leading-snug text-zinc-900" title={companyName}>
          {companyName}
        </span>
      </div>
    </div>
  );
}
