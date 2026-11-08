import { useEffect, useState } from "react";
import { useEmailCounts } from "../../../context/useEmailCounts";
import type { ComposingPresence } from "../../../types/api";

/** Quién más del equipo está respondiendo este correo; y avisa al resto mientras el editor propio está abierto. */
export function useComposingPresence(emailId: number, currentStaffId: number | undefined, composerOpen: boolean) {
  const { onComposing, setComposing, whoIsComposing } = useEmailCounts();
  const [composers, setComposers] = useState<ComposingPresence[]>([]);

  // Lo que ya estaba en curso al abrir, y lo que se avise después.
  useEffect(() => {
    let cancelled = false;
    whoIsComposing(emailId)
      .then((list) => {
        if (!cancelled) setComposers(list.filter((p) => p.staffId !== currentStaffId));
      })
      .catch(() => undefined);
    const off = onComposing((presence) => {
      if (presence.emailId !== emailId || presence.staffId === currentStaffId) return;
      setComposers((current) => {
        const others = current.filter((p) => p.staffId !== presence.staffId);
        return presence.active ? [...others, presence] : others;
      });
    });
    return () => {
      cancelled = true;
      off();
    };
  }, [emailId, onComposing, whoIsComposing, currentStaffId]);

  // Al cerrar el editor o cambiar de correo, el resto deja de verlo como «respondiendo».
  useEffect(() => {
    if (!composerOpen) return;
    setComposing(emailId, true);
    return () => setComposing(emailId, false);
  }, [composerOpen, emailId, setComposing]);

  return composers;
}
