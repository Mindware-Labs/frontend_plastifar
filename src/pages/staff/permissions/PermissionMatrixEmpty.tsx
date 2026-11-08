import { ShieldAlert, ShieldCheck } from "lucide-react";
import { EmptyResult } from "../../../components/ui/EmptyResult";

interface PermissionMatrixEmptyProps {
  /** Administrador sin revocaciones mirando «No permitidos»: no le falta nada. */
  adminWithoutRestrictions: boolean;
  /** Mirando «Permitidos» sin ninguno concedido. */
  nothingAllowed: boolean;
  /** Hay búsqueda o módulo que se pueden limpiar. */
  filtered: boolean;
  onClearFilters: () => void;
}

/** Explica por qué la matriz quedó vacía según el filtro y la situación del colaborador. */
export function PermissionMatrixEmpty({ adminWithoutRestrictions, nothingAllowed, filtered, onClearFilters }: PermissionMatrixEmptyProps) {
  return (
    <div className="py-12 text-center">
      {adminWithoutRestrictions ? (
        <div className="space-y-1">
          <ShieldCheck className="mx-auto size-9 text-emerald-500" />
          <p className="mt-2 text-[13px] font-semibold text-zinc-800">Sin permisos restringidos</p>
          <p className="mx-auto max-w-sm text-[12px] text-zinc-500">
            Al ser administrador activo del sistema, este colaborador posee autorización completa en todos los módulos y
            departamentos.
          </p>
        </div>
      ) : nothingAllowed ? (
        <div className="space-y-1">
          <ShieldAlert className="mx-auto size-9 text-amber-500" />
          <p className="mt-2 text-[13px] font-semibold text-zinc-800">Sin permisos concedidos</p>
          <p className="mx-auto max-w-sm text-[12px] text-zinc-500">
            Este colaborador no tiene departamentos con roles activos asignados, por lo que no puede realizar acciones
            dentro del panel.
          </p>
        </div>
      ) : filtered ? (
        <EmptyResult
          message="No se encontraron permisos coincidentes con los filtros aplicados."
          onClear={onClearFilters}
          clearLabel="Limpiar búsqueda y filtros"
        />
      ) : (
        <div className="text-[12.5px] text-faint">No hay permisos para mostrar.</div>
      )}
    </div>
  );
}
