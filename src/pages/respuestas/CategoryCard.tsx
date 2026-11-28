import { MessageSquareText, Pencil, Trash2 } from "lucide-react";
import type { KeyboardEvent } from "react";
import { PhoneCardAction } from "../../components/phone-list/PhoneCardAction";
import { CardCheckbox } from "../../components/phone-list/PhoneCatalogCard";
import { formatDateTime } from "../../lib/format";
import type { CategoriaResponseItem } from "../../types/api";
import { MetaPill } from "../tickets/list/TicketCardCompact";
import { getCategoryBadgeClasses } from "./cannedHelpers";

interface CategoryCardProps {
  item: CategoriaResponseItem;
  /** Quien puede escribir correo ve la casilla y las acciones. */
  canMailSend: boolean;
  checked: boolean;
  busy: boolean;
  onToggleSelect: (id: number) => void;
  onEdit: (item: CategoriaResponseItem) => void;
  onDelete: (item: CategoriaResponseItem) => void;
}

/** Tarjeta de categoría de plantillas para teléfono: distintivo, descripción, plantillas que agrupa y acciones. */
export function CategoryCard({ item, canMailSend, checked, busy, onToggleSelect, onEdit, onDelete }: CategoryCardProps) {
  const badge = getCategoryBadgeClasses(item.name, item.color);

  return (
    <article
      {...(canMailSend
        ? {
            tabIndex: 0,
            role: "button",
            "aria-label": `Editar ${item.name}`,
            onClick: () => onEdit(item),
            onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onEdit(item);
              }
            },
          }
        : {})}
      data-checked={checked || undefined}
      aria-busy={busy || undefined}
      className={`relative flex min-w-0 flex-col rounded-card border bg-white p-3.5 outline-none transition-[border-color,box-shadow,opacity] duration-200 ${
        checked
          ? "border-brand-red/45 shadow-card ring-2 ring-brand-red/12"
          : "border-line shadow-card focus-visible:ring-2 focus-visible:ring-brand-red/25"
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
    >
      <header className="flex items-start gap-3">
        {canMailSend && (
          <CardCheckbox checked={checked} label={`Seleccionar ${item.name}`} onToggle={() => onToggleSelect(item.id)} />
        )}
        <span
          className={`mt-[3px] inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[13px] font-semibold ${badge.badge}`}
        >
          <span className={`size-1.5 shrink-0 rounded-full ${badge.dot}`} />
          <span className="break-words">{item.name}</span>
        </span>
      </header>

      <div className={canMailSend ? "pl-9" : ""}>
        {item.description && <p className="mt-1.5 break-words text-[12.5px] leading-snug text-subtle">{item.description}</p>}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <MetaPill tone="none" title="Plantillas de esta categoría">
            <MessageSquareText aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
            <span className="font-semibold tabular-nums text-ink">
              {item.responseCount} {item.responseCount === 1 ? "plantilla" : "plantillas"}
            </span>
          </MetaPill>
        </div>
      </div>

      <footer className="mt-3 flex items-center justify-between gap-3 border-t border-line-soft pt-2.5">
        <div className="min-w-0 flex-1 text-[11.5px] leading-4 text-subtle">Actualizada {formatDateTime(item.updatedAt)}</div>
        {canMailSend && (
          <div className="flex shrink-0 items-center gap-1.5">
            <PhoneCardAction label={`Editar ${item.name}`} icon={Pencil} onClick={() => onEdit(item)} disabled={busy} />
            <PhoneCardAction label={`Eliminar ${item.name}`} icon={Trash2} onClick={() => onDelete(item)} disabled={busy} danger />
          </div>
        )}
      </footer>
    </article>
  );
}
