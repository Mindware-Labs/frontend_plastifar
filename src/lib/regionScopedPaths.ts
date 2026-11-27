/** Módulos que se dividen por región (división Guatemala); Roles no, porque es el mismo catálogo en las dos. */
const REGION_SCOPED_PATHS = [
  "/dashboard",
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

/** Las vistas de detalle (/modulo/:id) pertenecen a una sola región: cambiar de región dentro de ellas no aplica. */
function isDetailPath(pathname: string): boolean {
  return /\/\d+(?:\/|$)/.test(pathname);
}

export function isRegionScopedPath(pathname: string): boolean {
  if (isDetailPath(pathname)) return false;
  return REGION_SCOPED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
