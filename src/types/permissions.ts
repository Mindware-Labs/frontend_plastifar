// Espejo de api/Dtos/PermissionDtos.cs en el backend. GET /api/permissions/matrix
// y GET /api/staff/{id}/department-access devuelven exactamente estas formas.

/**
 * Clave estable del catalogo, con la convencion modulo.accion.
 *
 * ==================================================================
 * ES UNA UNION, NO `string`
 * ==================================================================
 * Era `string`, y eso convertia cada permiso en una cadena que nadie revisaba:
 * `can("setting.write")` —sin la ese— compila, no avisa y simplemente no
 * concede nunca. El sintoma es un boton que no aparece, que es exactamente lo
 * que se espera ver cuando alguien no tiene el permiso. Un fallo asi no se
 * distingue del funcionamiento correcto ni mirandolo.
 *
 * REGLA ESPEJO (seccion 4.2): esta lista es la misma que
 * `api/Security/PermissionCatalog.cs`. Si agregas un permiso alli, agregalo
 * aqui; si no, el frontend no podra nombrarlo y el compilador lo dira.
 *
 * Que el servidor mande la matriz como texto no lo debilita: esa respuesta se
 * castea sin validar de todos modos, asi que la union no promete nada sobre el
 * dato recibido. Lo que si hace es revisar cada literal que escribimos nosotros,
 * que es donde de verdad se cuelan las erratas.
 */
export type PermissionKey =
  | "staff.read"
  | "staff.write"
  | "roles.read"
  | "roles.write"
  | "departments.read"
  | "departments.write"
  | "sedes.read"
  | "sedes.write"
  | "clients.read"
  | "clients.write"
  | "mail.read"
  | "mail.send"
  | "mail.manage"
  | "mail.delete"
  | "tickets.read"
  | "tickets.create"
  | "tickets.edit"
  | "tickets.reply"
  | "tickets.delete"
  | "tickets.assign"
  | "tickets.close"
  | "tickets.read_all"
  | "quality.read"
  | "quality.write"
  | "quality.approve"
  // Reclamación de clientes, PF-FOR-034 (docs/plan/03, sección 12).
  | "claims.read"
  | "claims.write"
  | "claims.treat"
  // Discrepancia de carga, PF-FOR-291 (docs/plan/06, sección 12).
  | "discrepancies.read"
  | "discrepancies.write"
  // Retiro de mercancía, PF-FOR-068 (docs/plan/04, sección 12).
  | "withdrawals.read"
  | "withdrawals.write"
  // Tareas independientes. Espejo de PermissionCatalog.Tasks*.
  | "tasks.read"
  | "tasks.create"
  | "tasks.edit"
  | "tasks.comment"
  | "tasks.assign"
  | "tasks.close"
  | "tasks.delete"
  | "tasks.templates"
  | "reports.read"
  // Bitácora de auditoría: expone IP y navegador de cada acceso.
  | "audit.read"
  | "settings.write"
  | "regions.supervise";

export interface Permission {
  key: PermissionKey;
  /** Nombre legible en espanol; lo redacta el servidor, no el frontend. */
  label: string;
  /** Una linea sobre que habilita, para la fila de la matriz. */
  hint: string;
  /**
   * Permiso de lectura del que este depende. Conceder escritura sin lectura deja
   * un rol que puede crear cosas y no puede verlas.
   */
  requires?: PermissionKey;
  /**
   * La función que habilita todavía no existe (RF-O5). Se concede igual —para
   * cargar la matriz de la fuente por adelantado—, pero ningún endpoint la
   * comprueba: la matriz lo señala con «Función no disponible».
   */
  reserved: boolean;
}

export interface PermissionGroup {
  /** Modulo al que pertenecen: Personal, Clientes, Tickets… */
  module: string;
  permissions: Permission[];
}

export interface RoleSummary {
  id: number;
  name: string;
  isSystem: boolean;
  isActive: boolean;
  /**
   * El rol concede el catalogo completo de verdad (lo calcula el servidor a
   * partir de su lista de permisos). No confundir con `isSystem`: eso dice que
   * el rol no se edita, no que lo conceda todo.
   */
  grantsAll: boolean;
  /** Cuanta gente lo tiene asignado hoy; se muestra bajo la cabecera. */
  assignedStaff: number;
  /** Solo desde RD: gente de otras regiones con este rol, a quien también alcanza un cambio. */
  assignedStaffElsewhere?: number | null;
}

/** Estado completo de la matriz: que roles conceden que permisos. */
export interface PermissionMatrixResponse {
  groups: PermissionGroup[];
  roles: RoleSummary[];
  /** Por id de rol, las claves que concede. */
  grants: Record<number, PermissionKey[]>;
}

/** Concesiones de un rol tal como viajan en el guardado de la matriz. */
export interface RolePermissionsInput {
  roleId: number;
  permissions: PermissionKey[];
}

/**
 * Cuerpo de POST /api/permissions/matrix. El servidor aplica los roles en una
 * sola transaccion: o entran todos o no entra ninguno.
 */
export interface SavePermissionMatrixRequest {
  roles: RolePermissionsInput[];
}

export interface DepartmentAccess {
  departmentId: number;
  departmentName: string;
  roleId: number;
  roleName: string;
  /** Departamento principal del colaborador. Solo uno puede serlo. */
  isPrimary: boolean;
  grantedAt: string;
  grantedByName: string | null;
}

export interface StaffDetail {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneExt: string | null;
  isAdmin: boolean;
  isActive: boolean;
  isSalesRep: boolean;
  lastLoginAt: string | null;
  accesses: DepartmentAccess[];
  /** Usuario en el sistema anterior, si lo tiene (RF-O9). No sirve para entrar. */
  legacyUsername: string | null;
  /**
   * Verdadero cuando es el ultimo administrador activo: el sistema no puede
   * quedarse sin ninguno, asi que degradarlo o desactivarlo se bloquea.
   */
  isLastAdmin: boolean;
  /** Lo que esta persona puede hacer hoy, resuelto por el servidor (RF-P4). */
  effectivePermissions: EffectivePermission[];
  /** Permisos concedidos manualmente a nivel individual para este usuario. */
  grantedPermissions?: string[];
  /** Permisos revocados manualmente a nivel individual para este usuario. */
  revokedPermissions?: string[];
}

/** Un permiso y los departamentos donde esa persona lo ejerce. */
export interface EffectivePermission {
  permission: Permission;
  module: string;
  /** Vacio cuando alcanza a todos los departamentos (administrador). */
  departments: string[];
  scope: "todos" | "departamentos";
}
