import { CheckCircle2, Inbox, Pencil, Plug, Plus, Power, Trash2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { departmentsApi } from "../../api/departments";
import { settingsApi } from "../../api/settings";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { DataTable, HeadRow, Row, Td, Th } from "../../components/ui/DataTable";
import { HeaderTag } from "../../components/ui/HeaderTag";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ListPanel } from "../../components/ui/ListPanel";
import { RowAction } from "../../components/ui/RowAction";
import { SearchInput } from "../../components/ui/SearchInput";
import { Pagination } from "../../components/ui/Pagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { StatusDot } from "../../components/ui/StatusDot";
import { useReceipts } from "../../context/useReceipts";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import { usePagedList } from "../../hooks/usePagedList";
import { usePermissions } from "../../hooks/usePermissions";
import type { DepartmentResponse } from "../../types/api";
import { providerLabel, type Mailbox } from "../../types/settings";
import { freshCopy, useReferenceData } from "./catalogState";
import { MailboxModal } from "./MailboxModal";
import { useCatalogRowActions } from "./useCatalogRowActions";
import { departmentPath } from "../../lib/departments";

type ChipKey = "todos" | "activos" | "inactivos";
type TestResult = { ok: boolean; message: string };

/** El resultado de la prueba de conexión caduca a los 15 segundos. */
const TEST_RESULT_TTL = 15_000;

const syncFormat = new Intl.DateTimeFormat("es-DO", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** Anillo de espera sin role="status" propio para no duplicar anuncios en el botón. */
function TestingRing({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}

/**
 * Registro de buzones por departamento. El correo de la bandeja entra y sale
 * por Resend con la dirección de cada región; este registro todavía no enruta
 * nada, por eso los textos no prometen que la bandeja dependa de él.
 */
export function MailboxesSection() {
  const { can } = usePermissions();
  const canWrite = can("settings.write");
  // Las funciones, no el contexto: el contexto cambia con cada aviso y
  // volvia a disparar el efecto de abajo con el mismo resultado.
  const { done, failed } = useReceipts();

  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<ChipKey>("todos");
  const [pageSize, setPageSize] = useState(10);

  const [modal, setModal] = useState<"nuevo" | Mailbox | null>(null);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<{ id: number; result: TestResult } | null>(null);

  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, page, setPage, refresh } = usePagedList({
    queryKey: ["mailboxes"],
    fetch: settingsApi.mailboxes.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      status: chip === "todos" ? undefined : chip,
      sort: "recientes",
    },
    fallbackError: "No se pudieron cargar los buzones",
  });

  const departmentsRef = useReferenceData<DepartmentResponse[]>(["departments", "all"], departmentsApi.list, []);
  const departments = departmentsRef.data;

  // El aviso en línea cubre la carga inicial; el toast solo avisa cuando
  // la tabla sigue mostrando datos previos y el aviso no se ve.
  useLoadErrorReceipt(data === null || isStale ? null : error, "settings-mailboxes-list", refresh);
  useLoadErrorReceipt(
    departmentsRef.failed ? "No se pudieron cargar los departamentos: la columna queda sin nombre." : null,
    "settings-mailboxes-departments",
    departmentsRef.reload,
  );

  const listLoading = data === null || isStale;
  const rows = isStale ? [] : (data?.items ?? []);
  const counts = data?.counts;
  const isFiltering = debouncedSearch !== "" || chip !== "todos";

  // Muestra la ruta jerárquica para distinguir departamentos homónimos entre sedes.
  function departmentName(id: number) {
    return departmentPath(departments, id) ?? "—";
  }

  // El resultado de una prueba nombra una fila: al cambiar la lista deja de aplicar.
  function changeCriteria(apply: () => void) {
    setTestResult(null);
    apply();
  }

  function selectChip(next: ChipKey) {
    changeCriteria(() => {
      setChip(next);
      setPage(1);
    });
  }

  function clearFilters() {
    changeCriteria(() => {
      setSearch("");
      setChip("todos");
      setPage(1);
    });
  }

  useEffect(() => {
    if (!testResult) return;
    if (testResult.result.ok) {
      done({ action: "mailbox-test", title: testResult.result.message });
    } else {
      failed({ action: "mailbox-test", title: testResult.result.message });
    }
    const timer = window.setTimeout(() => setTestResult(null), TEST_RESULT_TTL);
    return () => window.clearTimeout(timer);
  }, [testResult, done, failed]);

  const { busyId, confirmation, closeConfirmation, askToggle, askDelete } = useCatalogRowActions<Mailbox>({
    refresh,
    toggle: {
      confirm: (mailbox) => ({
        tone: "warn",
        icon: Power,
        title: mailbox.isActive ? "Desactivar buzón" : "Reactivar buzón",
        description: mailbox.isActive ? (
          <>
            <strong className="font-semibold text-ink">{mailbox.displayName}</strong> queda inactivo y deja
            de ofrecerse al elegir el buzón de un departamento.
          </>
        ) : (
          <>
            <strong className="font-semibold text-ink">{mailbox.displayName}</strong> vuelve a estar
            disponible.
          </>
        ),
        confirmLabel: mailbox.isActive ? "Desactivar" : "Reactivar",
      }),
      run: async (mailbox) => {
        setTestResult(null);
        const current = await freshCopy(settingsApi.mailboxes.get, mailbox);
        // Sin secretRef el PUT borraría la referencia: se detiene si no está disponible.
        if (current.secretRef === null) {
          throw new Error("No se pudo leer la referencia al secreto de este buzón.");
        }
        await settingsApi.mailboxes.update(current.id, {
          address: current.address,
          displayName: current.displayName,
          provider: current.provider,
          departmentId: current.departmentId,
          secretRef: current.secretRef,
          isActive: !current.isActive,
        });
        return current;
      },
      done: (current) => ({
        action: current.isActive ? "desactivar-buzon" : "reactivar-buzon",
        title: current.isActive ? "Buzón desactivado" : "Buzón reactivado",
        detail: current.displayName,
      }),
      failed: (mailbox) => ({
        action: "toggle-buzon",
        title: mailbox.isActive ? "No se pudo desactivar el buzón" : "No se pudo reactivar el buzón",
      }),
    },
    /* El servidor sabe si algún departamento lo usa: su 409 sube al recibo con
       el motivo, y la salida es cambiarlo en esos departamentos o desactivarlo. */
    remove: {
      confirm: (mailbox) => ({
        tone: "danger",
        icon: Trash2,
        title: "Eliminar buzón",
        description: (
          <>
            <strong className="font-semibold text-ink">{mailbox.displayName}</strong> se borrará del
            registro. Solo es posible si ningún departamento lo tiene asignado; si alguno lo tiene,
            desactívalo en su lugar.
          </>
        ),
        confirmLabel: "Eliminar",
      }),
      run: async (mailbox) => {
        setTestResult(null);
        await settingsApi.mailboxes.remove(mailbox.id);
        return mailbox;
      },
      done: (mailbox) => ({ action: "eliminar-buzon", title: "Buzón eliminado", detail: mailbox.displayName }),
      failed: () => ({ action: "eliminar-buzon", title: "No se pudo eliminar el buzón" }),
    },
  });

  async function handleTest(mailbox: Mailbox) {
    setTestingId(mailbox.id);
    setTestResult(null);
    try {
      const result = await settingsApi.mailboxes.test(mailbox.id);
      setTestResult({ id: mailbox.id, result });
    } catch {
      setTestResult({
        id: mailbox.id,
        result: { ok: false, message: "No se pudo probar el buzón: inténtalo de nuevo" },
      });
    } finally {
      setTestingId(null);
    }
  }

  function openNew() {
    setTestResult(null);
    setModal("nuevo");
  }

  return (
    <>
      <ModuleHeader
        title="Buzones"
        summary={
          counts ? (
            <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
              <HeaderTag
                label={counts.all === 1 ? "buzón" : "buzones"}
                count={counts.all}
                active={chip === "todos"}
                onClick={() => selectChip("todos")}
                tone="neutral"
                title="Mostrar todos los buzones"
              />
              <span aria-hidden className="text-zinc-300">·</span>
              <HeaderTag
                label={counts.active === 1 ? "activo" : "activos"}
                count={counts.active}
                active={chip === "activos"}
                onClick={() => selectChip("activos")}
                tone="emerald"
                dot
                title="Filtrar por buzones activos"
              />
              <span aria-hidden className="text-zinc-300">·</span>
              <HeaderTag
                label={counts.inactive === 1 ? "inactivo" : "inactivos"}
                count={counts.inactive}
                active={chip === "inactivos"}
                onClick={() => selectChip("inactivos")}
                tone="red"
                dot
                title="Filtrar por buzones inactivos"
              />
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-faint">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
              Cargando los buzones registrados…
            </span>
          )
        }
        action={
          canWrite && (
            <Button size="sm" onClick={openNew} disabled={busyId !== null || testingId !== null}>
              <Plus className="h-[15px] w-[15px]" />
              Nuevo buzón
            </Button>
          )
        }
      />

      <ListPanel
        toolbar={
          <SearchInput
            value={search}
            onChange={(value) => changeCriteria(() => setSearch(value))}
            placeholder="Buscar por correo o nombre…"
            className="w-full sm:w-[260px]"
          />
        }
        footer={
          data !== null &&
          data.total > 0 && (
            <Pagination
              loading={listLoading}
              page={page}
              pageSize={pageSize}
              total={data.total}
              totalPages={data.totalPages}
              onPageChange={(next) => changeCriteria(() => setPage(next))}
              onPageSizeChange={(size) => changeCriteria(() => setPageSize(size))}
              noun="buzones"
            />
          )
        }
      >
        {listLoading ? (
          error !== null ? (
            <ErrorRetry className="p-4" onRetry={refresh}>{error}</ErrorRetry>
          ) : (
            <TableSkeleton rows={pageSize} columns={6} />
          )
        ) : rows.length === 0 ? (
          isFiltering ? (
            <EmptyResult message="Ningún buzón coincide con este filtro o búsqueda." onClear={clearFilters} />
          ) : (
            <ListEmptyState
              icon={Inbox}
              isFiltered={false}
              filteredTitle=""
              emptyTitle="Todavía no hay ningún buzón registrado."
              emptyDescription="Registra aquí las direcciones de correo de cada departamento. El correo de la bandeja entra y sale por la dirección de cada región."
              action={
                canWrite && (
                  <Button size="sm" onClick={openNew}>
                    <Plus className="h-[15px] w-[15px]" />
                    Nuevo buzón
                  </Button>
                )
              }
            />
          )
        ) : (
          <div className="plf-results-in">
            <DataTable>
              <thead>
                <HeadRow>
                  <Th>Buzón</Th>
                  <Th>Proveedor</Th>
                  <Th>Departamento</Th>
                  <Th>Última sincronización</Th>
                  <Th>Estado</Th>
                  {canWrite && <Th className="w-32 text-right">Acciones</Th>}
                </HeadRow>
              </thead>

              <tbody>
                {rows.map((mailbox) => (
                  <Row key={mailbox.id} busy={busyId === mailbox.id}>
                    <Td>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[12.5px] font-medium leading-tight text-ink">
                          {mailbox.displayName}
                        </span>
                        <span className="text-[11px] leading-tight text-faint">{mailbox.address}</span>
                      </span>
                    </Td>
                    <Td>
                      <Badge>{providerLabel(mailbox.provider)}</Badge>
                    </Td>
                    <Td className="text-[12.5px] text-subtle">{departmentName(mailbox.departmentId)}</Td>
                    <Td className="text-[12.5px] tabular-nums text-subtle">
                      {mailbox.lastSyncedAt ? (
                        syncFormat.format(new Date(mailbox.lastSyncedAt))
                      ) : (
                        <span className="text-faint">Nunca</span>
                      )}
                    </Td>
                    <Td>
                      <StatusDot active={mailbox.isActive} />
                    </Td>
                    {canWrite && (
                      <Td>
                        <div className="flex items-center justify-end gap-1">
                          <RowAction
                            label={`Probar ${mailbox.displayName}`}
                            icon={
                              testingId === mailbox.id
                                ? TestingRing
                                : testResult?.id === mailbox.id
                                  ? testResult.result.ok
                                    ? CheckCircle2
                                    : XCircle
                                  : Plug
                            }
                            onClick={() => handleTest(mailbox)}
                            disabled={testingId === mailbox.id || busyId === mailbox.id}
                          />
                          <RowAction
                            label={`Editar ${mailbox.displayName}`}
                            icon={Pencil}
                            onClick={() => {
                              setTestResult(null);
                              setModal(mailbox);
                            }}
                            disabled={busyId === mailbox.id}
                          />
                          <RowAction
                            label={
                              mailbox.isActive
                                ? `Desactivar ${mailbox.displayName}`
                                : `Reactivar ${mailbox.displayName}`
                            }
                            icon={Power}
                            onClick={() => askToggle(mailbox)}
                            disabled={busyId === mailbox.id}
                          />
                          <RowAction
                            label={`Eliminar ${mailbox.displayName}`}
                            icon={Trash2}
                            danger
                            onClick={() => askDelete(mailbox)}
                            disabled={busyId === mailbox.id}
                          />
                        </div>
                      </Td>
                    )}
                  </Row>
                ))}
              </tbody>
            </DataTable>
          </div>
        )}
      </ListPanel>

      {modal !== null && (
        <MailboxModal
          mailbox={modal === "nuevo" ? undefined : modal}
          departments={departments}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            const isEdit = modal !== "nuevo";
            done({
              action: isEdit ? "editar-buzon" : "crear-buzon",
              title: isEdit ? "Buzón actualizado" : "Buzón creado exitosamente",
              detail: saved.displayName,
            });
            refresh();
          }}
        />
      )}

      {confirmation && <ConfirmDialog {...confirmation} onClose={closeConfirmation} />}
    </>
  );
}
