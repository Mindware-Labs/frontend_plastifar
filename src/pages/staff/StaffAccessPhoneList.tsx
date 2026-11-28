import { Building2, Star, Trash2 } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import type { DepartmentAccess } from "../../types/permissions";

interface StaffAccessPhoneListProps {
  accesses: DepartmentAccess[];
  canWrite: boolean;
  busyDepartmentId: number | null;
  departmentLabel: (access: DepartmentAccess) => string;
  formatDate: (value: string | null) => string;
  onMakePrimary: (access: DepartmentAccess) => void;
  onRevoke: (access: DepartmentAccess) => void;
}

const metaLabelClass = "font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint";

/** Phone version of the department access table: one stacked block per access, actions at thumb size. */
export function StaffAccessPhoneList({
  accesses,
  canWrite,
  busyDepartmentId,
  departmentLabel,
  formatDate,
  onMakePrimary,
  onRevoke,
}: StaffAccessPhoneListProps) {
  return (
    <ul className="divide-y divide-line-soft">
      {accesses.map((access) => {
        const busy = busyDepartmentId === access.departmentId;
        const label = departmentLabel(access);
        return (
          <li key={access.departmentId} aria-busy={busy || undefined} className={`px-4 py-3 ${busy ? "opacity-60" : ""}`}>
            <div className="flex items-start gap-2.5">
              <span
                aria-hidden
                className="mt-px flex size-6 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-faint"
              >
                {access.isPrimary ? (
                  <Star className="size-3.5 fill-brand-gray text-brand-gray" />
                ) : (
                  <Building2 className="size-3.5" strokeWidth={2.25} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-[13.5px] font-semibold leading-snug text-ink">{label}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Badge>{access.roleName}</Badge>
                  {access.isPrimary && (
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-ink">
                      <Star aria-hidden className="size-3 fill-brand-gray text-brand-gray" />
                      Principal
                    </span>
                  )}
                </div>
              </div>
            </div>

            <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 pl-[34px] text-[12.5px]">
              <div className="min-w-0">
                <dt className={metaLabelClass}>Otorgado por</dt>
                <dd className="mt-0.5 break-words text-brand-gray">{access.grantedByName ?? "—"}</dd>
              </div>
              <div className="min-w-0">
                <dt className={metaLabelClass}>Desde</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-brand-gray">{formatDate(access.grantedAt)}</dd>
              </div>
            </dl>

            {canWrite && !access.isPrimary && (
              <div className="mt-3 flex items-center justify-end gap-2 pl-[34px]">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="!h-11 flex-1"
                  onClick={() => onMakePrimary(access)}
                  disabled={busy}
                >
                  <Star aria-hidden className="size-4" />
                  Hacer principal
                </Button>
                <button
                  type="button"
                  onClick={() => onRevoke(access)}
                  disabled={busy}
                  aria-label={`Revocar el acceso a ${label}`}
                  title={`Revocar el acceso a ${label}`}
                  className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white text-brand-red shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] active:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="size-[18px]" />
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
