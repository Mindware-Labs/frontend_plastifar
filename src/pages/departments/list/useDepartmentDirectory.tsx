import { Building } from "lucide-react";
import { fetchAllPages } from "../../../api/paging";
import { useMemo, useState } from "react";
import { departmentsApi } from "../../../api/departments";
import { sedesApi } from "../../../api/sedes";
import type { FilterOption } from "../../../components/ui/FilterDropdown";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../../hooks/useNoticeReceipts";
import { usePagedList } from "../../../hooks/usePagedList";
import type { DepartmentListResponse } from "../../../types/api";
import { useReferenceData } from "../../settings/catalogState";
import {
  isFilteringList,
  sedeFilterId,
  type ChipKey,
  type PagedDepartmentQuery,
  type TypeKey,
} from "./departmentListModel";

/** Criterios de búsqueda y filtros, lista paginada de servidor y opciones de sede. */
export function useDepartmentDirectory() {
  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<ChipKey>("todos");
  const [typeChip, setTypeChip] = useState<TypeKey>("todos");
  const [selectedSedeId, setSelectedSedeId] = useState<string>("todas");
  const [pageSize, setPageSize] = useState(10);

  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, page, setPage, refresh } = usePagedList<PagedDepartmentQuery, DepartmentListResponse>({
    queryKey: ["departments"],
    fetch: departmentsApi.listPaged,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      status: chip === "todos" ? undefined : chip,
      sedeId: sedeFilterId(selectedSedeId),
      type: typeChip === "todos" ? undefined : typeChip,
      includeInactive: true,
    },
    fallbackError: "No se pudieron cargar los departamentos",
  });

  const listLoading = data === null || isStale;
  const rows = isStale ? [] : (data?.items ?? []);

  // El aviso en línea cubre la carga inicial; el toast solo avisa si la tabla sigue mostrando datos previos.
  useLoadErrorReceipt(data === null || isStale ? null : error, "departments-list", refresh);

  const { data: sedesList } = useReferenceData(
    ["sedes", "active"],
    () =>
      fetchAllPages((page, pageSize) => sedesApi.list({ includeInactive: false, page, pageSize })).then((items) => ({ items })),
    null,
  );

  const counts = data?.counts;

  const sedeOptions = useMemo<FilterOption[]>(() => {
    const sedes = sedesList?.items ?? [];
    const options: FilterOption[] = [
      {
        value: "todas",
        label: "Todas las sedes",
        icon: <Building className="h-4 w-4 text-zinc-500" />,
      },
    ];

    for (const s of sedes) {
      options.push({
        value: String(s.id),
        label: s.name,
        icon: <Building className="h-4 w-4 text-zinc-500" />,
      });
    }

    options.push({
      value: "sin-sede",
      label: "Sin sede asignada",
      icon: <Building className="h-4 w-4 text-zinc-400" />,
    });

    return options;
  }, [sedesList]);

  const bulkSedeOptions = useMemo(
    () => [
      { value: "", label: "Sin sede asignada" },
      ...(sedesList?.items ?? []).map((s) => ({ value: String(s.id), label: s.name })),
    ],
    [sedesList],
  );

  const isFiltering = isFilteringList(debouncedSearch, chip, typeChip, selectedSedeId);

  function clearFilters() {
    setSearch("");
    setTypeChip("todos");
    setChip("todos");
    setSelectedSedeId("todas");
  }

  return {
    search,
    setSearch,
    chip,
    setChip,
    typeChip,
    setTypeChip,
    selectedSedeId,
    setSelectedSedeId,
    pageSize,
    setPageSize,
    data,
    error,
    page,
    setPage,
    refresh,
    listLoading,
    rows,
    counts,
    sedeOptions,
    bulkSedeOptions,
    isFiltering,
    clearFilters,
  };
}
