import { Building2, Plus } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "../../../components/ui/Button";
import { EmptyResult } from "../../../components/ui/EmptyResult";
import { ErrorRetry } from "../../../components/ui/ErrorRetry";
import { ListEmptyState } from "../../../components/ui/ListEmptyState";
import { TableSkeleton } from "../../../components/ui/Skeleton";
import { DepartmentsTable } from "./DepartmentsTable";

interface DepartmentsListBodyProps extends ComponentProps<typeof DepartmentsTable> {
  loading: boolean;
  error: string | null;
  pageSize: number;
  isFiltering: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
  onNew: () => void;
}

/** Cuerpo de la lista: carga, error con reintento, vacíos y tabla. */
export function DepartmentsListBody({
  loading,
  error,
  pageSize,
  isFiltering,
  onRetry,
  onClearFilters,
  onNew,
  ...table
}: DepartmentsListBodyProps) {
  if (loading) {
    return error !== null ? (
      <ErrorRetry className="p-4" onRetry={onRetry}>{error}</ErrorRetry>
    ) : (
      <TableSkeleton rows={pageSize} columns={7} />
    );
  }

  if (table.rows.length === 0) {
    return isFiltering ? (
      <EmptyResult
        message="Ningún departamento coincide con este filtro o búsqueda."
        onClear={onClearFilters}
      />
    ) : (
      <ListEmptyState
        icon={Building2}
        isFiltered={false}
        filteredTitle=""
        emptyTitle="Todavía no hay ningún departamento registrado."
        action={
          table.canWrite && (
            <Button size="sm" onClick={onNew}>
              <Plus className="h-[15px] w-[15px]" />
              Nuevo departamento
            </Button>
          )
        }
      />
    );
  }

  return <DepartmentsTable {...table} />;
}
