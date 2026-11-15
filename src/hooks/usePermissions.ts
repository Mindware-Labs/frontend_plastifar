import { useMemo } from "react";
import { useAuth } from "../context/useAuth";
import { useRegions } from "./useRegions";
import { useViewRegion } from "./useViewRegion";
import {
  can as canWith,
  departmentsWith as departmentsWithFor,
  effectivePermissions,
  type PermissionKey,
} from "../lib/permissions";

/**
 * Puerta de permisos de la interfaz. Toda pantalla que ofrezca una accion
 * pregunta aqui antes de pintarla, en vez de mirar `isAdmin`: el administrador
 * es un caso del permiso efectivo, no el criterio.
 *
 * Ocultar el boton no protege nada por si solo; el endpoint tiene que rechazar
 * igual. Lo que evita es que alguien llene un formulario para encontrarse un 403.
 */
export function usePermissions() {
  const { user } = useAuth();
  const viewing = useViewRegion() !== null;
  const { canEditInView } = useRegions();
  // Viendo otra región el servidor lo trata como administrador de ella; si esa vista es de solo lectura, solo consulta.
  const supervisorView = viewing && !canEditInView;
  const viewAdmin = viewing && canEditInView;

  return useMemo(() => {
    const holder = user && { ...user, isAdmin: user.isAdmin || viewAdmin, supervisorView };
    return {
      isAdmin: viewing ? viewAdmin : Boolean(user?.isAdmin),

      /** Supervisor viendo otra región en solo lectura: la interfaz no ofrece nada que escriba. */
      supervisorView,

      /** Fuera de la región madre roles y permisos se ven, pero se cambian desde RD; viendo otra región se usan los de la propia. */
      rolesManagedByParent: user?.regionIsParent === false,

      /** Personal (editar, desactivar, trasladar) exige ser administrador de verdad, también viendo otra región. */
      staffAdmin: Boolean(user?.isAdmin) && !supervisorView,

      /** «Puede en algun departamento», o «puede en este» si se pasa el id. */
      can: (permission: PermissionKey, departmentId?: number) =>
        canWith(holder, permission, departmentId),

      /** Lo compartido (roles, permisos) se pide sin la región vista: cuentan los permisos de la propia. */
      canShared: (permission: PermissionKey) => canWith(user, permission),

      /** Departamentos donde ejerce el permiso; para acotar listados y selectores. */
      departmentsWith: (permission: PermissionKey) => departmentsWithFor(holder, permission),

      /** Union de sus permisos. Vacia en un administrador: tiene el catalogo entero. */
      permissions: effectivePermissions(holder),
    };
  }, [user, viewing, viewAdmin, supervisorView]);
}
