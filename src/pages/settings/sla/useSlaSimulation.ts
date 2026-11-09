import { useEffect, useMemo, useState } from "react";
import { addWorkingMinutes, formatEquivalence, type SlaTimeUnit } from "../../../lib/sla";
import type { Holiday, Weekday } from "../../../types/settings";

interface UseSlaSimulationArgs {
  computedResolutionMinutes: number;
  businessHoursOnly: boolean;
  workdayStart: string;
  workdayEnd: string;
  workDays: string[];
  holidays: Holiday[];
  resolutionQty: string;
  resolutionUnit: SlaTimeUnit;
}

/** Estado del panel de simulación en vivo: apertura, reloj, vencimiento estimado y resumen del plazo. */
export function useSlaSimulation({
  computedResolutionMinutes,
  businessHoursOnly,
  workdayStart,
  workdayEnd,
  workDays,
  holidays,
  resolutionQty,
  resolutionUnit,
}: UseSlaSimulationArgs) {
  const [simulationOpen, setSimulationOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!simulationOpen) return;
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, [simulationOpen]);

  useEffect(() => {
    if (simulationOpen && computedResolutionMinutes <= 0) {
      setSimulationOpen(false);
    }
  }, [simulationOpen, computedResolutionMinutes]);

  const simulation = useMemo(() => {
    const shape = {
      businessHoursOnly,
      workdayStart,
      workdayEnd,
      workDays: workDays as Weekday[],
    };

    if (computedResolutionMinutes <= 0) return null;

    return {
      now,
      resolution: addWorkingMinutes(now, computedResolutionMinutes, shape, holidays),
    };
  }, [now, businessHoursOnly, workdayStart, workdayEnd, workDays, holidays, computedResolutionMinutes]);

  const plazoSummary = formatEquivalence(
    Number(resolutionQty) || 0,
    resolutionUnit,
    computedResolutionMinutes,
    businessHoursOnly,
  );

  return { simulationOpen, setSimulationOpen, simulation, plazoSummary };
}
