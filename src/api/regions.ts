import { apiRequest } from "./client";
import type { CurrentRegion, RegionListResponse } from "../types/regions";

export const regionsApi = {
  current: () => apiRequest<CurrentRegion>("/api/regions/current"),

  // Sin X-Region: si se perdió el permiso de supervisión, la lista igual responde y el panel vuelve a la región propia.
  list: () => apiRequest<RegionListResponse>("/api/regions", { headers: { "X-Region": "" } }),
};
