import { useSyncExternalStore } from "react";
import { getViewRegion, subscribeViewRegion } from "../lib/regionView";

/** Código de la región que se está viendo en modo supervisión, o null en la propia. */
export function useViewRegion(): string | null {
  return useSyncExternalStore(subscribeViewRegion, getViewRegion);
}
