import type { ComponentType } from "react";

export interface PhoneCardActionProps {
  /** Accessible name and tooltip: the button only shows an icon. */
  label: string;
  icon: ComponentType<{ className?: string }>;
  onClick: () => void;
  disabled?: boolean;
  /** Destructive actions (delete, deactivate) read in brand red. */
  danger?: boolean;
}

/**
 * 44 px phone card action: big enough for a thumb, never hover-only.
 * It stops the tap from bubbling so a card that opens on tap does not open as well.
 */
export function PhoneCardAction({ label, icon: Icon, onClick, disabled = false, danger = false }: PhoneCardActionProps) {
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
