import { apiRequest } from "./client";
import type { CurrentRegion } from "../types/regions";

export const regionsApi = {
  current: () => apiRequest<CurrentRegion>("/api/regions/current"),
};
