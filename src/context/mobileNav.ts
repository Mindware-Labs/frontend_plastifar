import { createContext, useContext, useLayoutEffect } from "react";

export interface MobileNavStore {
  /** Si el cajón de navegación móvil está abierto. */
  open: boolean;
  openNav: () => void;
  /** Hay correo o avisos sin leer: la hamburguesa lleva un punto. */
  pending: boolean;
  /** Una pantalla que pinta su propia hamburguesa la reclama mientras es visible; la franja global se oculta. */
  claimToggle: () => () => void;
}

export const MobileNavContext = createContext<MobileNavStore | null>(null);

export function useMobileNav(): MobileNavStore {
  const store = useContext(MobileNavContext);
  if (!store) throw new Error("useMobileNav debe usarse dentro del layout de la aplicación");
  return store;
}

/**
 * Para pantallas que llevan la hamburguesa en su propia fila superior: mientras `enabled` y visible,
 * la franja global desaparece y no hace falta una fila extra. Con `Activity` oculta, el efecto se libera solo.
 */
export function useOwnNavToggle(enabled: boolean): MobileNavStore {
  const store = useMobileNav();
  const { claimToggle } = store;

  // De layout y no de efecto: la franja global no llega a pintarse un fotograma de más.
  useLayoutEffect(() => {
    if (!enabled) return;
    return claimToggle();
  }, [enabled, claimToggle]);

  return store;
}
