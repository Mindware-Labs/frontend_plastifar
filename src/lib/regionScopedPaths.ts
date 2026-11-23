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

const NON_DETAIL_TICKET_SUBPATHS = new Set(["historico", "motivos", "veredictos"]);

/** Un ticket pertenece a una sola región; cambiar de región desde dentro del detalle provocaría error al recargar el mismo ID en la otra región. */
function isTicketDetailPath(pathname: string): boolean {
  if (!pathname.startsWith("/tickets/")) return false;
  const segment = pathname.slice("/tickets/".length).split("/")[0];
  return Boolean(segment) && !NON_DETAIL_TICKET_SUBPATHS.has(segment);
}

export function isRegionScopedPath(pathname: string): boolean {
  if (isTicketDetailPath(pathname)) return false;
  return REGION_SCOPED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
