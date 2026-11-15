import { Combine, CopyCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { clientsApi } from "../../api/clients";
import { ApiError } from "../../api/client";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog, type ConfirmDialogProps } from "../../components/ui/ConfirmDialog";
import { DataTable, HeadRow, Row, Td, Th } from "../../components/ui/DataTable";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useReceipts } from "../../context/useReceipts";
import { usePermissions } from "../../hooks/usePermissions";
import type {
  ClientMergeCounts,
  DuplicateClientRow,
  DuplicateGroup,
  DuplicateListResponse,
  DuplicateSignal,
} from "../../types/clients";
import { useCurrentRegion } from "../../hooks/useCurrentRegion";

const SIGNALS: Record<DuplicateSignal, { label: string; tone: "red" | "amber" | "neutral" }> = {
  TaxId: { label: "Mismo RNC", tone: "red" },
  Email: { label: "Mismo correo", tone: "red" },
  Name: { label: "Mismo nombre", tone: "amber" },
  Phone: { label: "Mismo teléfono", tone: "neutral" },
};

const dateFormat = new Intl.DateTimeFormat("es-DO", { day: "numeric", month: "short", year: "numeric" });

/** Se propone conservar el que más historial tiene: menos que mover y menos enlaces rotos fuera del sistema. */
function suggestedKeep(group: DuplicateGroup): number {
  return [...group.clients].sort(
    (a, b) =>
      b.ticketCount - a.ticketCount ||
      Number(b.isActive) - Number(a.isActive) ||
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )[0].id;
}

function groupKey(group: DuplicateGroup) {
  return group.clients.map((c) => c.id).join("-");
}

function addCounts(total: ClientMergeCounts, next: ClientMergeCounts): ClientMergeCounts {
  return {
    tickets: total.tickets + next.tickets,
    tasks: total.tasks + next.tasks,
    discrepancyLines: total.discrepancyLines + next.discrepancyLines,
    withdrawals: total.withdrawals + next.withdrawals,
    correctiveActionSheets: total.correctiveActionSheets + next.correctiveActionSheets,
    creditRequests: total.creditRequests + next.creditRequests,
    contactsMoved: total.contactsMoved + next.contactsMoved,
    contactsMerged: total.contactsMerged + next.contactsMerged,
  };
}

function summarize(counts: ClientMergeCounts): string {
  const parts = [
    [counts.tickets, "tickets"],
    [counts.tasks, "tareas"],
    [counts.contactsMoved + counts.contactsMerged, "contactos"],
    [counts.correctiveActionSheets, "HCA"],
    [counts.withdrawals, "retiros"],
    [counts.discrepancyLines, "líneas de discrepancia"],
    [counts.creditRequests, "notas de crédito"],
  ] as const;
  const moved = parts.filter(([n]) => n > 0).map(([n, label]) => `${n} ${label}`);
  return moved.length > 0 ? `Se movieron ${moved.join(", ")}.` : "No había registros que mover.";
}

function GroupCard({
  group,
  canWrite,
  onMerge,
}: {
  group: DuplicateGroup;
  canWrite: boolean;
  onMerge: (keep: DuplicateClientRow, others: DuplicateClientRow[]) => void;
}) {
  const [keepId, setKeepId] = useState(() => suggestedKeep(group));
  const keep = group.clients.find((c) => c.id === keepId) ?? group.clients[0];
  const others = group.clients.filter((c) => c.id !== keep.id);
  const { taxIdLabel } = useCurrentRegion();

  return (
    <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {group.signals.map((signal) => (
            <Badge key={signal} tone={SIGNALS[signal].tone}>
              {signal === "TaxId" ? `Mismo ${taxIdLabel}` : SIGNALS[signal].label}
            </Badge>
          ))}
          <span className="text-[11.5px] text-faint">{group.clients.length} fichas</span>
        </div>
        {canWrite && (
          <Button size="sm" variant="secondary" onClick={() => onMerge(keep, others)}>
            <Combine className="h-[15px] w-[15px]" />
            Fusionar en {keep.code}
          </Button>
        )}
      </div>

      <DataTable>
        <thead>
          <HeadRow>
            {canWrite && <Th className="w-20">Conservar</Th>}
            <Th className="w-28">Código</Th>
            <Th>Nombre</Th>
            <Th>{taxIdLabel}</Th>
            <Th>Teléfono</Th>
            <Th>Correo</Th>
            <Th className="text-right">Tickets</Th>
            <Th className="text-right">Contactos</Th>
            <Th className="whitespace-nowrap text-right">Alta</Th>
          </HeadRow>
        </thead>
        <tbody>
          {group.clients.map((client) => (
            <Row key={client.id} className={client.id === keep.id ? "bg-emerald-50/40" : undefined}>
              {canWrite && (
                <Td>
                  <input
                    type="radio"
                    name={`keep-${groupKey(group)}`}
                    checked={client.id === keep.id}
                    onChange={() => setKeepId(client.id)}
                    aria-label={`Conservar ${client.name}`}
                    className="accent-brand-red"
                  />
                </Td>
              )}
              <Td className="font-mono text-[12.5px] font-semibold tabular-nums">
                <Link to={`/clientes/${client.id}`} className="text-brand-red hover:underline">
                  {client.code}
                </Link>
              </Td>
              <Td className="text-[12.5px] font-medium text-ink">
                {client.name}
                {!client.isActive && <span className="ml-1.5 text-[11px] font-normal text-faint">Inactivo</span>}
              </Td>
              <Td className="text-[12px] tabular-nums text-subtle">{client.taxId ?? "—"}</Td>
              <Td className="text-[12px] tabular-nums text-subtle">{client.phone ?? "—"}</Td>
              <Td className="max-w-[220px] truncate text-[12px] text-subtle">{client.email ?? "—"}</Td>
              <Td className="text-right text-[12.5px] tabular-nums text-zinc-700">{client.ticketCount}</Td>
              <Td className="text-right text-[12.5px] tabular-nums text-zinc-700">{client.contactCount}</Td>
              <Td className="whitespace-nowrap text-right text-[12px] tabular-nums text-faint">
                {dateFormat.format(new Date(client.createdAt))}
              </Td>
            </Row>
          ))}
        </tbody>
      </DataTable>
    </section>
  );
}

/** Clientes que probablemente son el mismo, para revisarlos y fusionarlos. Nada se fusiona sin confirmar. */
export function ClientDuplicatesPage() {
  const { taxIdLabel } = useCurrentRegion();
  const { can } = usePermissions();
  const canWrite = can("clients.write");
  const receipts = useReceipts();
  const [data, setData] = useState<DuplicateListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(null);

  const load = useCallback(() => {
    clientsApi
      .duplicates()
      .then((result) => {
        setData(result);
        setError(null);
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "No se pudieron buscar los posibles duplicados."),
      );
  }, []);

  useEffect(load, [load]);

  function askMerge(keep: DuplicateClientRow, others: DuplicateClientRow[]) {
    setConfirmation({
      tone: "danger",
      icon: Combine,
      title: `Fusionar en ${keep.name}`,
      description: (
        <>
          Los tickets, tareas, contactos, HCA, retiros, discrepancias y notas de crédito de{" "}
          <strong className="font-semibold text-ink">
            {others.map((c) => `${c.name} (${c.code})`).join(", ")}
          </strong>{" "}
          pasarán a <strong className="font-semibold text-ink">{keep.name} ({keep.code})</strong>, y esas fichas
          quedarán dadas de baja. Los datos que le falten a {keep.code} ({taxIdLabel}, teléfono, correo) se completan con los
          del duplicado. No se puede deshacer desde el panel; queda registrado en la bitácora.
        </>
      ),
      confirmLabel: others.length === 1 ? "Fusionar" : `Fusionar ${others.length} fichas`,
      onConfirm: async () => {
        let total: ClientMergeCounts | null = null;
        // Si una falla a mitad, las ya fusionadas no vuelven atrás: la lista se recarga igual.
        try {
          for (const other of others) {
            const moved = await clientsApi.merge(keep.id, other.id);
            total = total ? addCounts(total, moved) : moved;
          }
        } finally {
          if (total) load();
        }
        receipts.done({
          action: "fusionar-clientes",
          title: `Fusionado en ${keep.name}`,
          detail: total ? summarize(total) : undefined,
        });
      },
    });
  }

  const groups = data?.groups ?? [];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ModuleHeader
        backTo="/clientes"
        backLabel="Volver al directorio de clientes"
        title="Posibles duplicados"
        summary={
          data === null
            ? "Buscando fichas repetidas…"
            : data.total === 0
              ? "No hay duplicados a la vista"
              : `${data.total} ${data.total === 1 ? "grupo" : "grupos"} para revisar${data.total > groups.length ? ` · se muestran los ${groups.length} primeros` : ""}`
        }
      />

      <div className="flex-1 min-h-0 space-y-3.5 overflow-y-auto pb-8">
        <p className="max-w-[90ch] text-[12.5px] leading-relaxed text-faint">
          Fichas que comparten {taxIdLabel}, correo, nombre o teléfono, en la ficha o en sus contactos. El {taxIdLabel} y el correo casi
          siempre señalan el mismo cliente; el nombre y el teléfono pueden ser sucursales distintas, revísalos antes
          de fusionar.
        </p>

        {error !== null && <ErrorRetry onRetry={load}>{error}</ErrorRetry>}

        {data === null && error === null && <TableSkeleton rows={6} columns={8} />}

        {data !== null && groups.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-card border border-line bg-white px-6 py-14 text-center shadow-card">
            <CopyCheck className="h-5 w-5 text-emerald-600" />
            <p className="text-[13.5px] font-medium text-ink">No se encontraron clientes repetidos.</p>
          </div>
        )}

        {groups.map((group) => (
          <GroupCard key={groupKey(group)} group={group} canWrite={canWrite} onMerge={askMerge} />
        ))}
      </div>

      {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}
    </div>
  );
}
