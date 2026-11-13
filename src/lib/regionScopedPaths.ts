/** Módulos que se dividen por región (división Guatemala); Roles no, porque es el mismo catálogo en las dos. */
const REGION_SCOPED_PATHS = [
  "/tickets",
  "/tareas",
  "/bandeja",
  "/clientes",
  "/staff",
  "/sedes",
  "/departamentos",
  "/reclamaciones",
  "/discrepancias",
  "/retiros",
  "/calidad/hca",
];

export function isRegionScopedPath(pathname: string): boolean {
  return REGION_SCOPED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
