import { useEffect, useState } from "react";
import { resolveStaffLabel } from "../../../lib/lookups";

/** Nombre del vendedor asignado; mientras resuelve uno nuevo se conserva el anterior. */
export function useSalesRepName(staffId: number | null) {
  const [name, setName] = useState<string | null>(null);
  const [prevStaffId, setPrevStaffId] = useState(staffId);
  if (staffId !== prevStaffId) {
    setPrevStaffId(staffId);
    if (staffId === null) setName(null);
  }

  useEffect(() => {
    if (staffId === null) return;
    let cancelled = false;
    resolveStaffLabel(String(staffId))
      .then((label) => {
        if (!cancelled) setName(label);
      })
      .catch(() => {
        if (!cancelled) setName(null);
      });

    return () => {
      cancelled = true;
    };
  }, [staffId]);

  return name;
}
