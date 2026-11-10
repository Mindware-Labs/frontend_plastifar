/** Título por defecto de la pestaña cuando la vista no declara el suyo. */
export const DEFAULT_DOCUMENT_TITLE = "Plastifar · Panel interno";

let pageTitle: string | null = null;
let unreadCount = 0;

function apply() {
  const badge = unreadCount > 0 ? `(${unreadCount > 99 ? "99+" : unreadCount}) ` : "";
  document.title = `${badge}${pageTitle ?? DEFAULT_DOCUMENT_TITLE}`;
}

/** Título de la vista actual; null vuelve al de por defecto. */
export function setPageTitle(title: string | null) {
  pageTitle = title;
  apply();
}

/** Correos sin leer: se antepone al título para verlos desde otra pestaña. */
export function setUnreadBadge(count: number) {
  unreadCount = count;
  apply();
}
