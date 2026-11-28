import type { ReactNode } from "react";
import { PhoneFilterSheet, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";

interface SettingsFiltersSheetProps {
  eyebrow: string;
  total: number | undefined;
  noun: string;
  nounSingular: string;
  /** Active sheet filters; with none there is nothing to clear. */
  activeCount: number;
  onClear: () => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  onClose: () => void;
  /** The section's own filters, one SheetField each. */
  children: ReactNode;
}

/** Phone filter sheet of a Configuración catalog: its own filters, then the page size. */
export function SettingsFiltersSheet({
  eyebrow,
  total,
  noun,
  nounSingular,
  activeCount,
  onClear,
  pageSize,
  onPageSizeChange,
  onClose,
  children,
}: SettingsFiltersSheetProps) {
  return (
    <PhoneFilterSheet
      eyebrow={eyebrow}
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? nounSingular : noun}`}
      canClear={activeCount > 0}
      onClear={onClear}
      onClose={onClose}
    >
      {children}
      <SheetSortFields pageSize={pageSize} onPageSizeChange={onPageSizeChange} noun={noun} />
    </PhoneFilterSheet>
  );
}
