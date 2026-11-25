import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Printer } from "lucide-react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { navigateToTicketFullView, type EnterpriseListReturnRecord } from "../../lib/enterpriseListReturn";
import { Button } from "../ui/Button";
import { Drawer } from "../ui/Drawer";
import { ErrorRetry } from "../ui/ErrorRetry";
import { EnterpriseFormExecutiveSummarySkeleton } from "../ui/Skeleton";

interface EnterpriseSummaryDrawerProps<T> {
  /** Clave del detalle en la caché; incluye el id del formulario. */
  queryKey: readonly unknown[];
  load: () => Promise<T>;
  /** Aviso cuando el detalle no se pudo cargar. */
  errorMessage: string;
  eyebrow: string;
  /** Título y descripción; `detail` es undefined mientras carga. */
  title: (detail: T | undefined) => string;
  description: (detail: T | undefined) => string;
  /** Hoja imprimible del formulario. */
  printPath: string;
  /** Destino de «Ver ficha completa»; con ticket, vuelve al listado al salir de él. */
  fullView: (detail: T) => { url: string; ticketId: number | null };
  onClose: () => void;
  getReturnSnapshot?: () => Omit<EnterpriseListReturnRecord, "ticketId"> | null;
  /** Cuerpo del resumen, ya con el detalle cargado. */
  children: (detail: T) => ReactNode;
}

/**
 * Resumen lateral de un formulario empresarial (reclamación, retiro,
 * discrepancia, HCA): carga del detalle, error con reintento y el pie
 * Imprimir / Cerrar / «Ver ficha completa». Cada módulo pone su cuerpo.
 */
export function EnterpriseSummaryDrawer<T>({
  queryKey,
  load,
  errorMessage,
  eyebrow,
  title,
  description,
  printPath,
  fullView,
  onClose,
  getReturnSnapshot,
  children,
}: EnterpriseSummaryDrawerProps<T>) {
  const navigate = useNavigate();
  const query = useQuery({ queryKey, queryFn: load });
  const detail = query.data;

  function openFullView() {
    if (!detail) return;
    const { url, ticketId } = fullView(detail);
    const snapshot = ticketId !== null ? (getReturnSnapshot?.() ?? null) : null;
    onClose();
    if (ticketId !== null && snapshot) {
      navigateToTicketFullView(navigate, url, ticketId, snapshot);
    } else {
      navigate(url);
    }
  }

  return (
    <Drawer
      title={title(detail)}
      eyebrow={eyebrow}
      description={description(detail)}
      maxWidth="max-w-[760px]"
      onClose={onClose}
      footer={({ requestClose }) => (
        <div className="flex w-full items-center justify-between gap-2">
          <Button
            size="sm"
            variant="secondary"
            aria-label="Imprimir"
            title="Imprimir"
            className="max-sm:w-9 max-sm:px-0"
            onClick={() => {
              onClose();
              navigate(printPath);
            }}
          >
            <Printer className="h-3.5 w-3.5 sm:mr-1" />
            <span className="max-sm:hidden">Imprimir</span>
          </Button>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={requestClose}>
              Cerrar
            </Button>
            <Button size="sm" variant="primary" disabled={!detail} onClick={openFullView}>
              <span>Ver ficha completa</span>
              <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    >
      {detail !== undefined ? (
        <div className="pb-2">{children(detail)}</div>
      ) : query.isError && !query.isFetching ? (
        <ErrorRetry onRetry={() => void query.refetch()}>{errorMessage}</ErrorRetry>
      ) : (
        <EnterpriseFormExecutiveSummarySkeleton />
      )}
    </Drawer>
  );
}
