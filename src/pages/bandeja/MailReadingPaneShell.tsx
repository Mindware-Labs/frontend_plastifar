import type { ReactNode } from "react";

interface MailReadingPaneShellProps {
  children: ReactNode;
  /** Sin animar cuando el contenido hace su propia entrada (el correo abierto entra al estar completo). */
  animate?: boolean;
}

/** Panel derecho de bandeja: misma entrada elástica que ficha de ticket. */
export function MailReadingPaneShell({ children, animate = true }: MailReadingPaneShellProps) {
  return (
    <div className={`flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${animate ? "animate-plf-receipt-in" : ""}`}>
      {children}
    </div>
  );
}
