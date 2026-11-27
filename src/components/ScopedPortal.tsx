import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { KEPT_PORTAL_ATTR, usePortalHost } from "../lib/portalHost";

interface ScopedPortalProps {
  children?: ReactNode;
  container: Element | DocumentFragment;
  portalKey?: string | null;
}

/**
 * Portal que, si apuntaba a document.body, monta en el contenedor de su vista viva para ocultarse con ella.
 *
 * Si apunta a otro contenedor (p. ej. `<main>`, para posicionarse respecto al área de contenido),
 * `<Activity hidden>` no lo oculta: el portal vive fuera del árbol DOM de la vista. Se envuelve en
 * una caja sin layout marcada con el id de la vista, que KeepAliveOutlet apaga y enciende junto a ella.
 */
export function ScopedPortal({ children, container, portalKey }: ScopedPortalProps) {
  const host = usePortalHost();
  if (container === document.body) return createPortal(children, host, portalKey);

  const viewId = host === document.body ? undefined : host.dataset.plfKeptView;
  if (viewId === undefined) return createPortal(children, container, portalKey);

  // Toma el estado del contenedor de la vista: un portal que se monta con la vista ya oculta nace oculto.
  return createPortal(
    <div {...{ [KEPT_PORTAL_ATTR]: viewId }} style={{ display: host.style.display === "none" ? "none" : "contents" }}>
      {children}
    </div>,
    container,
    portalKey,
  );
}
