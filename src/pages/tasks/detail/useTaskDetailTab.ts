import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { TaskDetailTab } from "../TaskTimelineSheet";
import { isTaskDetailTab } from "./taskDetailModel";

/** Pestaña activa de la ficha, inicializada y sincronizada con `?tab=`. */
export function useTaskDetailTab() {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TaskDetailTab>(() => {
    const initial = searchParams.get("tab");
    return isTaskDetailTab(initial) ? initial : "datos";
  });

  // Solo cuando ?tab= cambia: al volver a la vista viva se respeta la pestaña que se dejó abierta.
  const appliedUrlTabRef = useRef<string | null>(null);
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab === appliedUrlTabRef.current) return;
    appliedUrlTabRef.current = tab;
    if (isTaskDetailTab(tab)) setActiveTab(tab);
  }, [searchParams]);

  return [activeTab, setActiveTab] as const;
}
