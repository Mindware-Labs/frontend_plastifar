import type { KeyboardEvent } from "react";
import type { TicketListItemResponse } from "../../../../types/api";

/** La tarjeta entera actúa como botón: clic, Enter y Espacio abren la ficha. */
export function cardButtonProps(ticket: TicketListItemResponse, onOpen: (id: number) => void) {
  return {
    tabIndex: 0,
    role: "button" as const,
    "aria-label": `Abrir ticket ${ticket.number}: ${ticket.subject}`,
    onClick: () => onOpen(ticket.id),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onOpen(ticket.id);
      }
    },
  };
}

export function cardFrameClass(checked: boolean) {
  return checked
    ? "border-brand-red/45 ring-2 ring-brand-red/12 shadow-card"
    : "border-line shadow-card hover:border-hairline-hover/70 focus-visible:ring-2 focus-visible:ring-brand-red/25";
}
