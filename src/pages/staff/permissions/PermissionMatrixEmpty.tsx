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
    <div>
      {adminWithoutRestrictions ? (
        <EmptyResult
          icon={ShieldCheck}
          message="Sin permisos restringidos: al ser administrador activo, este colaborador tiene autorización completa en todos los módulos y departamentos."
        />
      ) : nothingAllowed ? (
        <EmptyResult
          icon={ShieldAlert}
          message="Sin permisos concedidos: este colaborador no tiene departamentos con roles activos, por lo que no puede realizar acciones en el panel."
        />
      ) : filtered ? (
        <EmptyResult
          message="No se encontraron permisos coincidentes con los filtros aplicados."
          onClear={onClearFilters}
          clearLabel="Limpiar búsqueda y filtros"
        />
      ) : (
        <EmptyResult icon={ShieldAlert} message="No hay permisos para mostrar." />
      )}
    </div>
  );
}
