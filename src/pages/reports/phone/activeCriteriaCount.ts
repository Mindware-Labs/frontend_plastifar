import type { ReportDefinition } from "../../../types/reports";
import type { ReportCriteria } from "../ReportFilters";
import { defaultRange } from "../useDateRange";

/** Criteria that actually narrow the current report: the count on the filter button. */
export function activeCriteriaCount(report: ReportDefinition, criteria: ReportCriteria): number {
  const has = (key: ReportDefinition["filters"][number]) => report.filters.includes(key);
  const range = defaultRange();
  let count = 0;
  if (has("range") && (criteria.from !== range.from || criteria.to !== range.to)) count += 1;
  if (has("client") && criteria.clientId) count += 1;
  if (has("productLine") && criteria.productLineId) count += 1;
  if (has("responsible") && criteria.responsibleStaffId) count += 1;
  if (has("salesRep") && criteria.salesRepStaffId) count += 1;
  if (has("clientType") && criteria.clientType) count += 1;
  if (has("activeOnly") && criteria.activeOnly) count += 1;
  return count;
}
