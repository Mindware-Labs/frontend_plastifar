import { FileText } from "lucide-react";
import type { ReactNode } from "react";
import { SelectChip } from "../../pages/tickets/list/ticketCardParts";

interface PhoneCaseCardProps {
  /** Código del caso: es también el control de selección. */
  code: string;
  checked: boolean;
  onToggleSelect: () => void;
  /** Abre el resumen lateral. */
  onOpen: () => void;
  /** Abre el documento oficial. */
  onOpenDocument: () => void;
  openLabel: string;
  documentLabel: string;
  status: ReactNode;
  title: string;
  /** Línea tenue bajo el título: motivo, ticket, línea de producto… */
  subtitle?: ReactNode;
  /** Píldoras de dato (monto, fecha, hallazgo). */
  pills?: ReactNode;
  /** Pie a la izquierda: autor, planta, despachador… */
  meta?: ReactNode;
}

/** Tarjeta de un caso (reclamación, discrepancia, retiro o HCA) para teléfono: código y estado, cliente, datos y acceso al documento. */
export function PhoneCaseCard({
  code,
  checked,
  onToggleSelect,
  onOpen,
  onOpenDocument,
  openLabel,
  documentLabel,
  status,
  title,
  subtitle,
  pills,
  meta,
}: PhoneCaseCardProps) {
  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={openLabel}
      data-checked={checked || undefined}
      onClick={(event) => (event.ctrlKey || event.metaKey ? onToggleSelect() : onOpen())}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      className={`group relative flex h-full min-w-0 flex-col rounded-card border bg-white p-3.5 outline-none transition-[border-color,box-shadow] duration-200 ${
        checked
          ? "border-brand-red/45 shadow-card ring-2 ring-brand-red/12"
          : "border-line shadow-card hover:border-hairline-hover/70 focus-visible:ring-2 focus-visible:ring-brand-red/25"
      }`}
    >
      <header className="flex items-center justify-between gap-2">
        <SelectChip number={code} checked={checked} readOnly={false} onToggle={onToggleSelect} large />
        {status}
      </header>

      <h3 title={title} className="mt-2.5 line-clamp-2 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
        {title}
      </h3>

      {subtitle && <p className="mt-1 line-clamp-2 break-words text-[12.5px] leading-snug text-subtle">{subtitle}</p>}

      {pills && <div className="mt-2.5 flex flex-wrap gap-1.5">{pills}</div>}

      <footer className="mt-3 flex items-center justify-between gap-3 border-t border-line-soft pt-2.5">
        <div className="min-w-0 flex-1 text-[11.5px] leading-4 text-subtle">{meta}</div>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpenDocument();
          }}
          aria-label={documentLabel}
          title={documentLabel}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border max-sm:h-11 border-zinc-200 bg-white px-2.5 text-[12px] font-medium text-zinc-700 shadow-2xs outline-none transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97]"
        >
          <FileText className="size-3.5 text-zinc-500" />
          Documento
        </button>
      </footer>
    </article>
  );
}
