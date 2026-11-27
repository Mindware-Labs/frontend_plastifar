import { createContext, useContext } from "react";

// Contenedor de los portales de la vista viva actual; fuera de ellas es null y los portales van a document.body.
export const PortalHostContext = createContext<HTMLElement | null>(null);

/** Donde montar un portal: el contenedor de la vista (se oculta con ella) o document.body. */
export function usePortalHost(): HTMLElement {
  return useContext(PortalHostContext) ?? document.body;
}

/** Marca de los portales de una vista viva que no van a document.body; KeepAliveOutlet los oculta con su vista. */
export const KEPT_PORTAL_ATTR = "data-plf-kept-portal";
