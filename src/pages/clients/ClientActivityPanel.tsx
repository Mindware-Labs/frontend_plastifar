import {
  FileWarning,
  ListTodo,
  PackageMinus,
  PackageSearch,
  ShieldCheck,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { claimsApi } from "../../api/claims";
import { ApiError } from "../../api/client";
import { discrepanciesApi } from "../../api/discrepancies";
import { qualityApi } from "../../api/quality";
import { tasksApi } from "../../api/tasks";
import { withdrawalsApi } from "../../api/withdrawals";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatTile } from "../../components/ui/StatTile";
import { usePermissions } from "../../hooks/usePermissions";
import type { PermissionKey } from "../../types/permissions";
import { ClaimStatusBadge } from "../claims/ClaimStatusBadge";
import { DiscrepancyStatusBadge } from "../discrepancies/DiscrepancyStatusBadge";
import { HcaStatusBadge } from "../quality/StatusBadges";
import { TaskStatusCell } from "../tasks/taskCells";
import { WithdrawalStatusBadge } from "../withdrawals/WithdrawalStatusBadge";
import { enterpriseFormDashboardPath } from "../../lib/enterpriseFormRoutes";

const RECENT = 5;

const dateFormat = new Intl.DateTimeFormat("es-DO", { day: "numeric", month: "short", year: "numeric" });

/**
 * Un día del calendario (`YYYY-MM-DD`, o la medianoche UTC con que se guarda la
 * detección de la HCA) se lee como día local: con `new Date("2026-11-25")` salía
 * el 24 en RD y en Guatemala. Un instante (alta, última actualización) sí se
 * convierte a la hora local.
 */
function shortDate(value: string | null, dayOnly: boolean) {
  if (!value) return "—";
  const parsed = dayOnly ? new Date(`${value.slice(0, 10)}T00:00:00`) : new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : dateFormat.format(parsed);
}

interface ActivityRow {
  id: number;
  to: string;
  reference: string;
  title: string;
  date: string | null;
  /** `date` es un día sin hora (fecha de la reclamación, de la solicitud, de la detección). */
  dayOnly?: boolean;
  status: ReactNode;
  flag?: string;
}

interface ActivityData {
  total: number;
  open: number;
  /** Cómo se llama «abierto» en ese módulo: abiertas, sin aprobar, en curso. */
  openLabel: string;
  note?: string;
  rows: ActivityRow[];
}

interface ActivityModule {
  key: string;
  title: string;
  icon: LucideIcon;
  permission: PermissionKey;
  empty: string;
  load: (clientId: number) => Promise<ActivityData>;
}

/** Cada módulo con su propio listado: así respeta los permisos y el alcance que ya aplica. */
const MODULES: ActivityModule[] = [
  {
    key: "tareas",
    title: "Tareas",
    icon: ListTodo,
    permission: "tasks.read",
    empty: "Sin tareas para este cliente.",
    load: async (clientId) => {
      const page = await tasksApi.list({ page: 1, pageSize: RECENT, clientId, sort: "actividad", dir: "desc" });
      return {
        total: page.counts.all,
        open: page.counts.pending + page.counts.inProgress,
        openLabel: "abiertas",
        note: page.counts.overdue > 0 ? `${page.counts.overdue} vencidas` : undefined,
        rows: page.items.map((t) => ({
          id: t.id,
          to: `/tareas/${t.id}`,
          reference: t.number,
          title: t.title,
          date: t.updatedAt,
          status: <TaskStatusCell status={t.status} />,
          flag: t.isOverdue ? "Vencida" : undefined,
        })),
      };
    },
  },
  {
    key: "reclamaciones",
    title: "Reclamaciones",
    icon: FileWarning,
    permission: "claims.read",
    empty: "Sin reclamaciones de este cliente.",
    load: async (clientId) => {
      const page = await claimsApi.list({ page: 1, pageSize: RECENT, clientId });
      return {
        total: page.counts.all,
        open: page.counts.all - page.counts.closed,
        openLabel: "abiertas",
        rows: page.items.map((c) => ({
          id: c.id,
          to: enterpriseFormDashboardPath("claim", c.id, c.ticketId),
          reference: c.ticketNumber,
          title: c.reasonOther?.trim() || c.reason,
          date: c.claimDate,
          dayOnly: true,
          status: <ClaimStatusBadge status={c.status} />,
        })),
      };
    },
  },
  {
    key: "discrepancias",
    title: "Discrepancias",
    icon: PackageSearch,
    permission: "discrepancies.read",
    empty: "Sin discrepancias de carga para este cliente.",
    load: async (clientId) => {
      const page = await discrepanciesApi.list({ page: 1, pageSize: RECENT, clientId });
      return {
        total: page.counts.all,
        open: page.counts.all - page.counts.approved,
        openLabel: "sin aprobar",
        note: page.counts.withFinding > 0 ? `${page.counts.withFinding} con hallazgo de seguridad` : undefined,
        rows: page.items.map((d) => ({
          id: d.id,
          to: enterpriseFormDashboardPath("discrepancy", d.id, d.ticketId),
          reference: d.number,
          title: `${d.lineCount} ${d.lineCount === 1 ? "línea" : "líneas"} · ticket ${d.ticketNumber}`,
          date: d.createdAt,
          status: <DiscrepancyStatusBadge status={d.status} />,
          flag: d.hasSecurityFinding ? "Hallazgo" : undefined,
        })),
      };
    },
  },
  {
    key: "retiros",
    title: "Retiros de mercancía",
    icon: PackageMinus,
    permission: "withdrawals.read",
    empty: "Sin retiros para este cliente.",
    load: async (clientId) => {
      const page = await withdrawalsApi.list({ page: 1, pageSize: RECENT, clientId });
      return {
        total: page.counts.all,
        open: page.counts.requested + page.counts.approved,
        openLabel: "en curso",
        rows: page.items.map((w) => ({
          id: w.id,
          to: enterpriseFormDashboardPath("withdrawal", w.id, w.ticketId),
          reference: w.number,
          title: `${w.reason} · ${w.lineCount} ${w.lineCount === 1 ? "línea" : "líneas"}`,
          date: w.requestDate,
          dayOnly: true,
          status: <WithdrawalStatusBadge status={w.status} />,
        })),
      };
    },
  },
  {
    key: "hca",
    title: "HCA",
    icon: ShieldCheck,
    permission: "quality.read",
    empty: "Sin hojas de acción correctiva para este cliente.",
    load: async (clientId) => {
      const page = await qualityApi.sheets.list({ page: 1, pageSize: RECENT, clientId });
      return {
        total: page.counts.all,
        open: page.counts.all - page.counts.closed,
        openLabel: "abiertas",
        rows: page.items.map((s) => ({
          id: s.id,
          to: s.ticketId != null ? enterpriseFormDashboardPath("sheet", s.id, s.ticketId) : `/calidad/hca/${s.id}`,
          reference: s.number,
          title: s.description,
          date: s.detectedAt,
          dayOnly: true,
          status: <HcaStatusBadge status={s.status} />,
        })),
      };
    },
  },
];

type ModuleState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: ActivityData };

function CardHeader({ icon: Icon, title, summary }: { icon: LucideIcon; title: string; summary?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-faint" />
        <h4 className="font-heading text-[11.5px] font-bold uppercase tracking-wider text-ink">{title}</h4>
      </div>
      {summary && <span className="text-[11.5px] text-faint tabular-nums">{summary}</span>}
    </div>
  );
}

function ModuleCard({
  module,
  state,
  onRetry,
}: {
  module: ActivityModule;
  state: ModuleState;
  onRetry: () => void;
}) {
  const summary =
    state.status === "ready"
      ? `${state.data.open} ${state.data.openLabel} · ${state.data.total} en total`
      : undefined;

  return (
    <section
      id={`actividad-${module.key}`}
      className="scroll-mt-4 overflow-hidden rounded-card border border-line bg-white shadow-card"
    >
      <CardHeader icon={module.icon} title={module.title} summary={summary} />

      {state.status === "loading" && (
        <div className="space-y-2 p-4">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full rounded" delay={i * 40} />
          ))}
        </div>
      )}

      {state.status === "error" && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 text-[12.5px] text-subtle">
          <span>{state.message}</span>
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      )}

      {state.status === "ready" && state.data.rows.length === 0 && (
        <EmptyResult icon={module.icon} message={module.empty} />
      )}

      {state.status === "ready" && state.data.rows.length > 0 && (
        <>
          <ul className="divide-y divide-line-soft">
            {state.data.rows.map((row) => (
              <li key={row.id}>
                <Link
                  to={row.to}
                  className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-zinc-50"
                >
                  <span className="w-24 shrink-0 font-mono text-[12px] font-semibold text-brand-red tabular-nums">
                    {row.reference}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium text-ink">{row.title}</span>
                    <span className="text-[11px] text-faint">
                      {shortDate(row.date, row.dayOnly ?? false)}
                      {row.flag && <span className="font-medium text-brand-red"> · {row.flag}</span>}
                    </span>
                  </span>
                  <span className="shrink-0">{row.status}</span>
                </Link>
              </li>
            ))}
          </ul>
          {(state.data.note || state.data.total > state.data.rows.length) && (
            <p className="border-t border-line-soft px-4 py-2 text-[11.5px] text-faint">
              {state.data.note && <span className="font-medium text-brand-red">{state.data.note}</span>}
              {state.data.note && state.data.total > state.data.rows.length && " · "}
              {state.data.total > state.data.rows.length &&
                `Las ${state.data.rows.length} más recientes de ${state.data.total}`}
            </p>
          )}
        </>
      )}
    </section>
  );
}

/**
 * Vista 360: todo lo que el cliente tiene abierto en cada módulo, en una pantalla.
 * Solo aparecen los módulos que quien consulta puede leer.
 */
export function ClientActivityPanel({
  clientId,
  ticketsOpen,
  ticketsTotal,
}: {
  clientId: number;
  ticketsOpen: number | null;
  ticketsTotal: number | null;
}) {
  const { can } = usePermissions();
  const visible = MODULES.filter((m) => can(m.permission));
  const [states, setStates] = useState<Record<string, ModuleState>>({});

  const fetchModule = useCallback(
    (module: ActivityModule) => {
      module
        .load(clientId)
        .then((data) => setStates((current) => ({ ...current, [module.key]: { status: "ready", data } })))
        .catch((err) =>
          setStates((current) => ({
            ...current,
            [module.key]: {
              status: "error",
              message: err instanceof ApiError ? err.message : `No se pudo cargar ${module.title.toLowerCase()}.`,
            },
          })),
        );
    },
    [clientId],
  );

  function retry(module: ActivityModule) {
    setStates((current) => ({ ...current, [module.key]: { status: "loading" } }));
    fetchModule(module);
  }

  // Sin estado previo cuenta como cargando; el padre remonta el panel al cambiar de cliente.
  const visibleKeys = visible.map((m) => m.key).join(",");
  useEffect(() => {
    for (const module of MODULES) {
      if (visibleKeys.split(",").includes(module.key)) fetchModule(module);
    }
  }, [fetchModule, visibleKeys]);

  function scrollTo(key: string) {
    document.getElementById(`actividad-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const tileValue = (state: ModuleState | undefined) =>
    state?.status === "ready" ? String(state.data.open) : state?.status === "error" ? "—" : "…";

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <Link to={`/clientes/${clientId}/historial`} className="block">
          <StatTile label="Tickets" indicator={<Ticket className="h-3.5 w-3.5 text-faint" />}>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-heading text-[18px] font-bold text-ink tabular-nums">
                {ticketsOpen ?? "…"}
              </span>
              <span className="text-[11px] text-faint">
                abiertos{ticketsTotal !== null ? ` de ${ticketsTotal}` : ""}
              </span>
            </div>
          </StatTile>
        </Link>
        {visible.map((module) => {
          const state = states[module.key];
          const Icon = module.icon;
          return (
            <button key={module.key} type="button" onClick={() => scrollTo(module.key)} className="block text-left">
              <StatTile label={module.title} indicator={<Icon className="h-3.5 w-3.5 text-faint" />}>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-heading text-[18px] font-bold text-ink tabular-nums">
                    {tileValue(state)}
                  </span>
                  <span className="truncate text-[11px] text-faint">
                    {state?.status === "ready" ? `${state.data.openLabel} de ${state.data.total}` : ""}
                  </span>
                </div>
              </StatTile>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-faint">
          No tienes permiso para ver tareas, reclamaciones, discrepancias, retiros ni HCA.
        </p>
      ) : (
        <div className="grid gap-3.5 lg:grid-cols-2">
          {visible.map((module) => (
            <ModuleCard
              key={module.key}
              module={module}
              state={states[module.key] ?? { status: "loading" }}
              onRetry={() => retry(module)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
