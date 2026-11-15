import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { regionsApi } from "../api/regions";
import { useAuth } from "../context/useAuth";
import { getViewRegion, setViewRegion } from "../lib/regionView";
import { useViewRegion } from "./useViewRegion";

/**
 * Selector de región de un supervisor (división Guatemala, fase 4): qué
 * regiones hay, cuál se está viendo y cómo cambiar. Al cambiar se descarta lo
 * leído de la otra región, para que ninguna pantalla muestre datos mezclados.
 */
export function useRegions() {
  const { user } = useAuth();
  const view = useViewRegion();
  // Caduca al minuto: si le retiran la supervisión, las pestañas de región se van sin recargar la página.
  const { data } = useQuery({
    queryKey: ["regions", "list", user?.staffId],
    queryFn: () => regionsApi.list(),
    enabled: Boolean(user),
    staleTime: 60_000,
  });

  const regions = data?.regions ?? [];
  const canSupervise = Boolean(data?.canSupervise);
  const canEditInView = Boolean(data?.canEditInView);
  const homeCode = user?.regionCode ?? regions.find((region) => region.isParent)?.code ?? null;

  // Sin el permiso (revocado, o sesión de otra persona) no se queda viendo la otra región.
  useEffect(() => {
    if (data && !data.canSupervise && getViewRegion()) setViewRegion(null);
  }, [data]);

  const switchTo = useCallback(
    (code: string) => {
      const next = code === homeCode ? null : code;
      if (next === getViewRegion()) return;
      // Lo leído de la otra región se descarta en queryClient.ts, al cambiar la vista.
      setViewRegion(next);
    },
    [homeCode],
  );

  return {
    regions,
    canSupervise,
    canEditInView,
    homeCode,
    activeCode: view ?? homeCode,
    viewing: view ? (regions.find((region) => region.code === view) ?? null) : null,
    home: regions.find((region) => region.code === homeCode) ?? null,
    switchTo,
  };
}
