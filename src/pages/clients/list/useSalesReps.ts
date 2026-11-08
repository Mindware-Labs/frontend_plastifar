import { useEffect, useState } from "react";
import { fetchAllPages } from "../../../api/paging";
import { staffApi } from "../../../api/staff";
import type { SalesRep } from "./clientListModel";

const LOAD_ERROR = "No se pudieron cargar los vendedores: la tabla los muestra como «—» y su filtro queda vacío.";

function fetchSalesReps(): Promise<SalesRep[]> {
  return fetchAllPages((page, pageSize) =>
    staffApi.list({ page, pageSize, status: "activos", sort: "nombre", dir: "asc" }),
  ).then((items) => items.map((s) => ({ id: s.id, name: `${s.firstName} ${s.lastName}` })));
}

/** Vendedores activos para la tabla y su filtro; si fallan, la pantalla sigue y el error se puede reintentar. */
export function useSalesReps() {
  const [salesReps, setSalesReps] = useState<SalesRep[]>([]);
  const [referenceError, setReferenceError] = useState<string | null>(null);

  useEffect(() => {
    fetchSalesReps()
      .then(setSalesReps)
      .catch(() => setReferenceError(LOAD_ERROR));
  }, []);

  function reload() {
    setReferenceError(null);
    return fetchSalesReps()
      .then(setSalesReps)
      .catch(() => setReferenceError(LOAD_ERROR));
  }

  return { salesReps, referenceError, reload };
}
