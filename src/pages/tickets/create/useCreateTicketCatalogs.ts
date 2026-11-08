import { useEffect, useEffectEvent, useState } from "react";
import { departmentsApi } from "../../../api/departments";
import { ticketsApi } from "../../../api/tickets";
import type { DepartmentResponse, TicketCreateOptionsResponse } from "../../../types/api";

// Caché en memoria para carga inmediata sin parpadeos ni bloqueos
let cachedCatalogs: TicketCreateOptionsResponse | null = null;
let cachedDepartmentTree: DepartmentResponse[] | null = null;
let inflightCatalogs: Promise<TicketCreateOptionsResponse> | null = null;
let inflightDepartmentTree: Promise<DepartmentResponse[]> | null = null;

function loadCatalogs(): Promise<TicketCreateOptionsResponse> {
  if (cachedCatalogs) return Promise.resolve(cachedCatalogs);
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

  // Con caché la promesa resuelve al instante; así también se recoge lo que otra apertura cargó mientras tanto.
  useEffect(() => {
    loadCatalogs()
      .then((data) => {
        setCatalogs(data);
        setLoadingCatalogs(false);
      })
      .catch((err) => {
        setLoadingCatalogs(false);
        reportLoadError(err instanceof Error ? err.message : "Error al cargar catálogos");
      });
  }, []);

  useEffect(() => {
    if (cachedDepartmentTree) return;
    loadDepartmentTree()
      .then((tree) => setDepartmentTree(tree))
      .catch(() => setDepartmentTree(undefined));
  }, []);

  return { catalogs, loadingCatalogs, departmentTree };
}
