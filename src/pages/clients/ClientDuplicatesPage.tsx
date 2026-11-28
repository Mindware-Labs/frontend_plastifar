import { CalendarPlus, Combine, CopyCheck, Mail, Phone, Ticket, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { clientsApi } from "../../api/clients";
import { ApiError } from "../../api/client";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyResult } from "../../components/ui/EmptyResult";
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
import { useIsMobile } from "../../hooks/useIsMobile";
import { MetaPill } from "../tickets/list/TicketCardCompact";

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

/** Phone version of one row: the whole card is the «Conservar» radio, so a tap anywhere picks it. */
function DuplicateClientCard({
  client,
  radioName,
  kept,
  canWrite,
  taxIdLabel,
  onKeep,
}: {
  client: DuplicateClientRow;
  radioName: string;
  kept: boolean;
  canWrite: boolean;
  taxIdLabel: string;
  onKeep: () => void;
}) {
  const indent = canWrite ? "pl-9" : "";
  const body = (
    <>
      <div className="flex items-start gap-3">
        {canWrite && (
          <span className="flex size-6 shrink-0 items-center justify-center">
            <input
              type="radio"
              name={radioName}
              checked={kept}
              onChange={onKeep}
              aria-label={`Conservar ${client.name}`}
              className="size-5 accent-brand-red"
            />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
            {client.name}
            {!client.isActive && <span className="ml-1.5 text-[11.5px] font-normal text-faint">Inactivo</span>}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
            <Link
              to={`/clientes/${client.id}`}
              className="inline-flex min-h-8 items-center font-mono font-semibold tabular-nums text-brand-red hover:underline"
            >
              {client.code}
            </Link>
            {client.taxId && (
              <span className="tabular-nums text-subtle">
                {taxIdLabel}: {client.taxId}
              </span>
            )}
          </p>
        </div>
        {kept && canWrite && (
          <span className="shrink-0 rounded-edge bg-emerald-100/80 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-800">
            Se conserva
          </span>
        )}
      </div>

      <div className={`mt-1 flex flex-col gap-1 text-[12.5px] text-subtle ${indent}`}>
        <span className="flex min-w-0 items-center gap-2">
          <Phone aria-hidden className="size-3.5 shrink-0 text-faint" />
          <span className="truncate tabular-nums">{client.phone ?? "Sin teléfono"}</span>
        </span>
        <span className="flex min-w-0 items-center gap-2">
          <Mail aria-hidden className="size-3.5 shrink-0 text-faint" />
          <span className="truncate">{client.email ?? "Sin correo"}</span>
        </span>
      </div>

      <div className={`mt-2.5 flex flex-wrap gap-1.5 ${indent}`}>
        <MetaPill tone="none" title="Tickets del cliente">
          <Ticket aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className="font-semibold tabular-nums text-ink">
            {client.ticketCount} {client.ticketCount === 1 ? "ticket" : "tickets"}
          </span>
        </MetaPill>
        <MetaPill tone="none" title="Contactos del cliente">
          <Users aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className="font-semibold tabular-nums text-ink">
            {client.contactCount} {client.contactCount === 1 ? "contacto" : "contactos"}
          </span>
        </MetaPill>
        <MetaPill tone="none" title="Fecha de alta">
          <CalendarPlus aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className="tabular-nums">Alta {dateFormat.format(new Date(client.createdAt))}</span>
        </MetaPill>
      </div>
    </>
  );

  const shell = "block min-h-11 min-w-0 rounded-card border p-3.5 transition-[border-color,background-color] duration-200";
  if (!canWrite) return <div className={`${shell} border-line bg-white`}>{body}</div>;
  return (
    <label
      className={`${shell} cursor-pointer active:bg-zinc-50/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-red/25 ${
        kept ? "border-emerald-300 bg-emerald-50/40" : "border-line bg-white"
      }`}
    >
      {body}
    </label>
  );
}

/** Phone group: signals, one card per client to pick the one kept, and a full-width merge button. */
function PhoneGroupCard({
  group,
  keep,
  canWrite,
  taxIdLabel,
  onKeep,
  onMerge,
}: {
  group: DuplicateGroup;
  keep: DuplicateClientRow;
  canWrite: boolean;
  taxIdLabel: string;
  onKeep: (id: number) => void;
  onMerge: () => void;
}) {
  return (
    <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-line-soft px-3.5 py-2.5">
        {group.signals.map((signal) => (
          <Badge key={signal} tone={SIGNALS[signal].tone}>
            {signal === "TaxId" ? `Mismo ${taxIdLabel}` : SIGNALS[signal].label}
          </Badge>
        ))}
        <span className="text-[11.5px] text-faint">{group.clients.length} fichas</span>
      </div>

      <div className="flex flex-col gap-2 p-2.5">
        {canWrite && <p className="px-1 text-[12px] text-subtle">Toca la ficha que se conserva.</p>}
        {group.clients.map((client) => (
          <DuplicateClientCard
            key={client.id}
            client={client}
            radioName={`keep-${groupKey(group)}`}
            kept={client.id === keep.id}
            canWrite={canWrite}
            taxIdLabel={taxIdLabel}
            onKeep={() => onKeep(client.id)}
          />
        ))}
      </div>

      {canWrite && (
        <div className="border-t border-line-soft p-2.5">
          <Button variant="secondary" onClick={onMerge} className="!h-11 w-full justify-center">
            <Combine className="size-4" />
            Fusionar en {keep.code}
          </Button>
        </div>
      )}
    </section>
  );
}

function GroupCard({
  group,
  canWrite,
  phone,
  onMerge,
}: {
  group: DuplicateGroup;
  canWrite: boolean;
  phone: boolean;
  onMerge: (keep: DuplicateClientRow, others: DuplicateClientRow[]) => void;
}) {
  const [keepId, setKeepId] = useState(() => suggestedKeep(group));
  const keep = group.clients.find((c) => c.id === keepId) ?? group.clients[0];
  const others = group.clients.filter((c) => c.id !== keep.id);
  const { taxIdLabel } = useCurrentRegion();

  if (phone) {
    return (
      <PhoneGroupCard
        group={group}
        keep={keep}
        canWrite={canWrite}
        taxIdLabel={taxIdLabel}
        onKeep={setKeepId}
        onMerge={() => onMerge(keep, others)}
      />
    );
  }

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
  const phone = useIsMobile(639);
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
  const summary =
    data === null
      ? "Buscando fichas repetidas…"
      : data.total === 0
        ? "No hay duplicados a la vista"
        : `${data.total} ${data.total === 1 ? "grupo" : "grupos"} para revisar${data.total > groups.length ? ` · se muestran los ${groups.length} primeros` : ""}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* On phones the summary leaves the header and opens the content, like the list pages. */}
      <ModuleHeader
        backTo="/clientes"
        backLabel="Volver al directorio de clientes"
        title={<span className="max-sm:text-[18px]">Posibles duplicados</span>}
        summary={phone ? undefined : summary}
        navToggle
      />

      <div className="flex-1 min-h-0 space-y-3.5 overflow-y-auto pb-8">
        {phone && <p className="text-[13px] font-semibold text-ink">{summary}</p>}
        <p className="max-w-[90ch] text-[12.5px] leading-relaxed text-faint">
          Fichas que comparten {taxIdLabel}, correo, nombre o teléfono, en la ficha o en sus contactos. El {taxIdLabel} y el correo casi
          siempre señalan el mismo cliente; el nombre y el teléfono pueden ser sucursales distintas, revísalos antes
          de fusionar.
        </p>

        {error !== null && <ErrorRetry onRetry={load}>{error}</ErrorRetry>}

        {data === null && error === null && <TableSkeleton rows={6} columns={8} />}

        {data !== null && groups.length === 0 && (
          <div className="rounded-card border border-line bg-white shadow-card">
            <EmptyResult icon={CopyCheck} message="No se encontraron clientes repetidos." />
          </div>
        )}

        {groups.map((group) => (
          <GroupCard key={groupKey(group)} group={group} canWrite={canWrite} phone={phone} onMerge={askMerge} />
        ))}
      </div>

      {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}
    </div>
  );
}
