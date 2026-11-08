import { useState } from "react";
import { useReceipts } from "../../../context/useReceipts";
import type { LoadDiscrepancy } from "../../../types/discrepancies";
import {
  allNegativeChecks,
  applyCheckChoice,
  hasPositiveFinding,
  initialChecks,
  NOTIFICATION_ITEM,
  type SecurityChecks,
} from "./securityChecklist";

/** Evaluación de los 9 puntos de seguridad del paso 3. */
export function useSecurityChecks(existing: LoadDiscrepancy["checks"] | undefined) {
  const receipts = useReceipts();
  const [checks, setChecks] = useState<SecurityChecks>(() => initialChecks(existing));
  const anyPositive = hasPositiveFinding(checks);

  const toggle = (itemNumber: number, choice: "Positivo" | "Negativo") => {
    if (itemNumber === NOTIFICATION_ITEM && !anyPositive) return;
    const becomesFinding = checks[itemNumber] !== "Positivo" && choice === "Positivo";
    if (becomesFinding && itemNumber !== NOTIFICATION_ITEM) {
      receipts.failed({
        action: "hallazgo-seguridad",
        title: "Hallazgo de seguridad detectado",
        detail: `Punto #${itemNumber}: el punto #9 se ha habilitado y es obligatorio para notificar a Seguridad y Logística.`,
      });
    }
    setChecks((prev) => applyCheckChoice(prev, itemNumber, choice));
  };

  return { checks, setChecks, anyPositive, toggle, markAllNegative: () => setChecks(allNegativeChecks()) };
}
