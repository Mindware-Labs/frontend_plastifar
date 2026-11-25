import type { ReactNode } from "react";
import { useConfigNoticeReceipt } from "../../../hooks/useNoticeReceipts";

// Piezas comunes a los resultados de reportes.

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-[13.5px] text-faint">{children}</p>;
}

/** Aviso de alcance del reporte: toast, no banner en la página. */
export function ReportScopeNotice({ action, detail }: { action: string; detail: string }) {
  useConfigNoticeReceipt(true, action, "Alcance del reporte", detail);
  return null;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-2 mt-6 font-heading text-[13px] font-semibold tracking-[-0.01em] text-ink">
      {children}
    </h3>
  );
}
