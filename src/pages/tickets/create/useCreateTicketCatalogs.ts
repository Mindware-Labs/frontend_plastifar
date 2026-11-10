import { useEffect, useEffectEvent, useState } from "react";
import { departmentsApi } from "../../../api/departments";
import { ticketsApi } from "../../../api/tickets";
import type { DepartmentResponse, TicketCreateOptionsResponse } from "../../../types/api";

// Caché en memoria para carga inmediata sin parpadeos ni bloqueos
let cachedCatalogs: TicketCreateOptionsResponse | null = null;
let cachedDepartmentTree: DepartmentResponse[] | null = null;
let inflightCatalogs: Promise<TicketCreateOptionsResponse> | null = null;
let inflightDepartmentTree: Promise<DepartmentResponse[]> | null = null;

/** Con `fresh` repite la consulta aunque haya caché: el personal y los departamentos cambian entre aperturas. */
function loadCatalogs(fresh = false): Promise<TicketCreateOptionsResponse> {
  if (cachedCatalogs && !fresh) return Promise.resolve(cachedCatalogs);
  if (!inflightCatalogs) {
    inflightCatalogs = ticketsApi
      .createOptions()
      .then((data) => {
        cachedCatalogs = data;
        return data;
      })
      .finally(() => {
        inflightCatalogs = null;
      });
  }
  return inflightCatalogs;
}

function loadDepartmentTree(): Promise<DepartmentResponse[]> {
  if (cachedDepartmentTree) return Promise.resolve(cachedDepartmentTree);
  if (!inflightDepartmentTree) {
    inflightDepartmentTree = departmentsApi
      .list({ includeInactive: true })
      .then((data) => {
        cachedDepartmentTree = data;
        return data;
      })
      .finally(() => {
        inflightDepartmentTree = null;
      });
  }
  return inflightDepartmentTree;
}

/** Clientes, motivos, departamentos y personal para el alta, compartidos entre aperturas del formulario. */
export function useCreateTicketCatalogs(onLoadError: (message: string) => void) {
  const [catalogs, setCatalogs] = useState<TicketCreateOptionsResponse | null>(() => cachedCatalogs);
  const [loadingCatalogs, setLoadingCatalogs] = useState(() => !cachedCatalogs);
  const [departmentTree, setDepartmentTree] = useState<DepartmentResponse[] | undefined>(
    () => cachedDepartmentTree ?? undefined,
  );
  const reportLoadError = useEffectEvent(onLoadError);

  // Con caché se pinta al instante y se revalida en segundo plano, para no ofrecer personal o departamentos viejos.
  useEffect(() => {
    let active = true;
    const hadCache = cachedCatalogs !== null;
    loadCatalogs(true)
      .then((data) => {
        if (!active) return;
        setCatalogs(data);
        setLoadingCatalogs(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadingCatalogs(false);
        if (!hadCache) reportLoadError(err instanceof Error ? err.message : "Error al cargar catálogos");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cachedDepartmentTree) return;
    loadDepartmentTree()
      .then((tree) => setDepartmentTree(tree))
      .catch(() => setDepartmentTree(undefined));
  }, []);

  return { catalogs, loadingCatalogs, departmentTree };
}
