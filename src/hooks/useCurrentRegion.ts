import { useQuery } from "@tanstack/react-query";
import { regionsApi } from "../api/regions";
import { useAuth } from "../context/useAuth";
import { useViewRegion } from "./useViewRegion";

/**
 * Región de quien usa el panel (división Guatemala, fase 3): rotula el dato
 * fiscal del cliente y propone la moneda de retiros y reclamaciones. Mientras
 * carga responde como RD, que es lo que el panel hacía antes de la división.
 */
export function useCurrentRegion() {
  const { user } = useAuth();
  const view = useViewRegion();
  const { data } = useQuery({
    queryKey: ["regions", "current", user?.staffId, view],
    queryFn: () => regionsApi.current(),
    enabled: Boolean(user),
    staleTime: Infinity,
  });

  const taxIdLabel = data?.taxIdLabel ?? "RNC";
  return {
    region: data ?? null,
    taxIdLabel,
    /** En RD el campo también admite cédula; en otras regiones va solo su etiqueta. */
    taxIdFieldLabel: taxIdLabel === "RNC" ? "RNC / Cédula" : taxIdLabel,
    defaultCurrency: data?.defaultCurrency ?? "DOP",
  };
}
