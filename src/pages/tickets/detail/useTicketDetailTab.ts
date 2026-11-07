import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { TicketDetailTab } from "../TicketTimelineSheet";
import { isTicketDetailTab } from "./ticketDetailModel";

/** Pestaña activa de la ficha, inicializada y sincronizada con `?tab=`. */
export function useTicketDetailTab() {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TicketDetailTab>(() => {
    const initial = searchParams.get("tab");
    return isTicketDetailTab(initial) ? initial : "datos";
  });

  // Solo cuando ?tab= cambia: al volver a la vista viva se respeta la pestaña que se dejó abierta.
  const appliedUrlTabRef = useRef<string | null>(null);
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab === appliedUrlTabRef.current) return;
    appliedUrlTabRef.current = tab;
    if (isTicketDetailTab(tab)) setActiveTab(tab);
  }, [searchParams]);

  return [activeTab, setActiveTab] as const;
}
