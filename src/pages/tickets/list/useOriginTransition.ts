import { useState } from "react";
import type { TicketOriginFilter } from "../ticketLegacy";

/** Al pasar entre Actuales e Histórico la lista entra por su lado y vuelve a «todos» sin selección. */
export function useOriginTransition(origin: TicketOriginFilter, onChange: () => void) {
  const [prevOrigin, setPrevOrigin] = useState(origin);
  const [listMotionKey, setListMotionKey] = useState(0);
  const [listEnterMotion, setListEnterMotion] = useState<"forward" | "back">("forward");

  if (prevOrigin !== origin) {
    setPrevOrigin(origin);
    setListEnterMotion(origin === "legacy" ? "forward" : "back");
    onChange();
    setListMotionKey((key) => key + 1);
  }

  return { listMotionKey, listEnterMotion };
}
