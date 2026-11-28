import type { ComponentType, KeyboardEvent, ReactNode } from "react";
import { CardCheckbox } from "../../../components/phone-list/PhoneCatalogCard";
import { StatusDot } from "../../../components/ui/StatusDot";

export interface SettingsCardAction {
  key: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}

interface SettingsPhoneCardProps {
  title: string;
  active: boolean;
  /** Dimmed and untappable while a row action is in flight. */
  busy: boolean;
  /** Tapping the card opens the editor; without it (read-only) the card is inert. */
  onOpen?: () => void;
  openLabel?: string;
  /** Only sections with bulk actions pass a selection. */
  selection?: { checked: boolean; onToggle: () => void };
  /** Faint line under the title: address, English name… */
  subtitle?: ReactNode;
  /** Data pills: type, priority, plant, members… */
  pills?: ReactNode;
  /** Footer, left side: last sync, schedule… */
  meta?: ReactNode;
  actions: SettingsCardAction[];
}

/** 44 px card action: thumb-sized and never hover-only. */
function CardActionButton({ label, icon: Icon, onClick, disabled = false, danger = false }: Omit<SettingsCardAction, "key">) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] active:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? "text-brand-red" : "text-zinc-600"
      }`}
    >
      <Icon className="size-[18px]" />
    </button>
  );
}

/** Phone card for a Configuración catalog row: name and status, data pills, and the row actions within thumb reach. */
export function SettingsPhoneCard({
  title,
  active,
  busy,
  onOpen,
  openLabel,
  selection,
  subtitle,
  pills,
  meta,
  actions,
}: SettingsPhoneCardProps) {
  const checked = selection?.checked ?? false;
  const hasFooter = meta !== undefined || actions.length > 0;

  return (
    <article
      {...(onOpen
        ? {
            tabIndex: 0,
            role: "button",
            "aria-label": openLabel ?? `Editar ${title}`,
            onClick: onOpen,
            onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onOpen();
              }
            },
          }
        : {})}
      data-checked={checked || undefined}
      aria-busy={busy || undefined}
      className={`relative flex min-w-0 flex-col rounded-card border bg-white p-3.5 outline-none transition-[border-color,box-shadow,opacity] duration-200 ${
        onOpen ? "cursor-pointer active:bg-zinc-50/60" : ""
      } ${
        checked
          ? "border-brand-red/45 shadow-card ring-2 ring-brand-red/12"
          : "border-line shadow-card focus-visible:ring-2 focus-visible:ring-brand-red/25"
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
    >
      <header className="flex items-start gap-3">
        {selection && <CardCheckbox checked={checked} label={`Seleccionar ${title}`} onToggle={selection.onToggle} />}
        <h3
          title={title}
          className="mt-[3px] min-w-0 flex-1 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink"
        >
          {title}
        </h3>
        <span className="mt-[3px] shrink-0">
          <StatusDot active={active} />
        </span>
      </header>

      {(subtitle || pills) && (
        <div className={selection ? "pl-9" : ""}>
          {subtitle && <div className="mt-1.5 break-words text-[12.5px] leading-snug text-subtle">{subtitle}</div>}
          {pills && <div className="mt-2.5 flex flex-wrap gap-1.5">{pills}</div>}
        </div>
      )}

      {hasFooter && (
        <footer className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line-soft pt-2.5">
          <div className="min-w-0 flex-1 text-[11.5px] leading-4 text-subtle">{meta}</div>
          {actions.length > 0 && (
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              {actions.map(({ key, ...action }) => (
                <CardActionButton key={key} {...action} />
              ))}
            </div>
          )}
        </footer>
      )}
    </article>
  );
}
