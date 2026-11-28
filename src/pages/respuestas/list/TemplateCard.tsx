import { Bookmark, Clock, MessageSquareText, Pencil, Trash2 } from "lucide-react";
import type { KeyboardEvent } from "react";
import { PhoneCardAction } from "../../../components/phone-list/PhoneCardAction";
import { CardCheckbox } from "../../../components/phone-list/PhoneCatalogCard";
import { templateToReadablePlain } from "../../../lib/cannedVariables";
import { formatDateTime } from "../../../lib/format";
import type { CannedResponseResponse, CategoriaResponseItem } from "../../../types/api";
import { MetaPill } from "../../tickets/list/TicketCardCompact";
import { getCategoryBadgeClasses } from "../cannedHelpers";
import type { ParsedTemplateRow } from "./templateListModel";

interface TemplateCardProps {
  item: ParsedTemplateRow;
  categories: CategoriaResponseItem[] | null;
  /** Quien puede escribir correo ve la casilla; las acciones además exigen ser dueño o administrador. */
  canMailSend: boolean;
  manageable: boolean;
  checked: boolean;
  busy: boolean;
  onToggleSelect: (id: number) => void;
  onPreview: (item: CannedResponseResponse) => void;
  onEdit: (item: CannedResponseResponse) => void;
  onDelete: (item: CannedResponseResponse) => void;
}

/** Tarjeta de plantilla para teléfono: categoría y título, asunto, extracto, usos y acciones; tocarla abre la vista previa. */
export function TemplateCard({
  item,
  categories,
  canMailSend,
  manageable,
  checked,
  busy,
  onToggleSelect,
  onPreview,
  onEdit,
  onDelete,
}: TemplateCardProps) {
  const { category, cleanTitle, cleanBody, suggestedSubject } = item.parsed;
  const matched = categories?.find((c) => c.name.toLowerCase() === category.toLowerCase());
  const badge = getCategoryBadgeClasses(category, matched?.color);

  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={`Ver la plantilla ${cleanTitle}`}
      data-checked={checked || undefined}
      aria-busy={busy || undefined}
      onClick={() => onPreview(item)}
      onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPreview(item);
        }
      }}
      className={`relative flex min-w-0 cursor-pointer flex-col rounded-card border bg-white p-3.5 outline-none transition-[border-color,box-shadow,opacity] duration-200 ${
        checked
          ? "border-brand-red/45 shadow-card ring-2 ring-brand-red/12"
          : "border-line shadow-card focus-visible:ring-2 focus-visible:ring-brand-red/25"
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
    >
      <header className="flex items-start gap-3">
        {canMailSend && (
          <CardCheckbox
            checked={checked}
            label={`Seleccionar ${cleanTitle}`}
            onToggle={() => onToggleSelect(item.id)}
          />
        )}
        <div className="min-w-0 flex-1">
          <span
            className={`inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11.5px] font-semibold ${badge.badge}`}
          >
            <span className={`size-1.5 shrink-0 rounded-full ${badge.dot}`} />
            <span className="truncate">{category}</span>
          </span>
          <h3 className="mt-1.5 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">{cleanTitle}</h3>
        </div>
      </header>

      <div className={canMailSend ? "pl-9" : ""}>
        {suggestedSubject && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] font-medium leading-snug text-zinc-700">
            <Bookmark aria-hidden className="mt-0.5 size-3.5 shrink-0 text-faint" />
            <span className="min-w-0 break-words">{suggestedSubject}</span>
          </p>
        )}
        <p className="mt-1.5 line-clamp-3 break-words text-[12.5px] leading-snug text-subtle">
          {templateToReadablePlain(cleanBody)}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <MetaPill tone="none" title="Veces que se insertó en un correo">
            <MessageSquareText aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
            <span className="font-semibold tabular-nums text-ink">
              {item.usageCount} {item.usageCount === 1 ? "uso" : "usos"}
            </span>
          </MetaPill>
          {item.lastUsedAt && (
            <MetaPill tone="none" title="Último uso">
              <Clock aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
              <span className="truncate tabular-nums text-ink">{formatDateTime(item.lastUsedAt)}</span>
            </MetaPill>
          )}
        </div>
      </div>

      <footer className="mt-3 flex items-center justify-between gap-3 border-t border-line-soft pt-2.5">
        <div className="min-w-0 flex-1 text-[11.5px] leading-4 text-subtle">
          Creada por {item.createdByName} · {formatDateTime(item.createdAt)}
        </div>
        {canMailSend && manageable && (
          <div className="flex shrink-0 items-center gap-1.5">
            <PhoneCardAction label={`Editar ${cleanTitle}`} icon={Pencil} onClick={() => onEdit(item)} disabled={busy} />
            <PhoneCardAction label={`Eliminar ${cleanTitle}`} icon={Trash2} onClick={() => onDelete(item)} disabled={busy} danger />
          </div>
        )}
      </footer>
    </article>
  );
}
