import { useCallback, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { GlobalHotkeys } from "../components/app/GlobalHotkeys";
import { InboxAlerts } from "../components/app/InboxAlerts";
import { MobileTopBar } from "../components/app/MobileTopBar";
import { Sidebar } from "../components/app/Sidebar";
import { ReceiptStack } from "../components/app/ReceiptStack";
import { EmailCountsProvider } from "../context/EmailCountsContext";
import { NotificationsProvider } from "../context/NotificationsContext";
import { ReceiptProvider } from "../context/ReceiptContext";
import { MobileNavContext, type MobileNavStore } from "../context/mobileNav";
import { BreadcrumbLabelContext } from "../context/useBreadcrumb";
import { useEmailCounts } from "../context/useEmailCounts";
import { useNotifications } from "../context/useNotifications";
import { KeepAliveOutlet } from "./KeepAliveOutlet";
import { PageChromeProvider } from "./PageChromeContext";
import { usePageChromeStore } from "./usePageChrome";
import { usePageMeta } from "./usePageMeta";
import { useCurrentRegion } from "../hooks/useCurrentRegion";
import { useIsMobile } from "../hooks/useIsMobile";
import { RegionViewNotice } from "../components/app/RegionViewNotice";
import { useViewRegion } from "../hooks/useViewRegion";

export function AppLayout() {
  // Se pide al entrar: los formularios con moneda y la ficha del cliente la usan al abrirse.
  useCurrentRegion();
  return (
    <EmailCountsProvider>
      <NotificationsProvider>
        <ReceiptProvider>
          <PageChromeProvider>
            <Shell />
          </PageChromeProvider>
        </ReceiptProvider>
      </NotificationsProvider>
    </EmailCountsProvider>
  );
}

/**
 * El armazón.
 *
 * Vive dentro de `PageChromeProvider` porque la barra lee lo que cada pantalla
 * declaró, y el proveedor de la etiqueta dinámica del breadcrumb se monta acá
 * por la misma razón: `useDynamicBreadcrumb` llevaba tres pantallas publicando
 * un nombre en un contexto que no tenía proveedor, así que no se renderizaba en
 * ninguna parte.
 */
function Shell() {
  const { setDynamicLabel } = usePageChromeStore();
  usePageMeta();
  // Al cambiar de región se vuelven a montar las vistas guardadas: ninguna conserva datos de la otra.
  const viewRegion = useViewRegion();

  // Bajo lg la barra lateral es un cajón que abre la barra superior; se cierra al cambiar de ruta o al pasar a escritorio.
  const isNarrow = useIsMobile(1023);
  const { pathname } = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname || (!isNarrow && navOpen)) {
    setSeenPath(pathname);
    setNavOpen(false);
  }

  // Las pantallas que llevan la hamburguesa en su propia fila superior la reclaman; sin ninguna, se pinta la franja global.
  const [navHosts, setNavHosts] = useState(0);
  const claimToggle = useCallback(() => {
    setNavHosts((count) => count + 1);
    return () => setNavHosts((count) => count - 1);
  }, []);
  const { counts } = useEmailCounts();
  const { unreadCount } = useNotifications();
  const pending =
    (counts ? counts.inbox.unread + counts.archived.unread + counts.starred.unread + counts.trash.unread : 0) > 0 ||
    unreadCount > 0;
  const mobileNav = useMemo<MobileNavStore>(
    () => ({ open: navOpen, openNav: () => setNavOpen(true), pending, claimToggle }),
    [navOpen, pending, claimToggle],
  );

  return (
    <MobileNavContext.Provider value={mobileNav}>
      <div className="no-print print:hidden">
        <InboxAlerts />
      </div>
      <GlobalHotkeys />
      {/* El lienzo ya no empieza en el area de contenido: lo lleva el shell
          entero, y el carril lateral y la barra superior flotan encima como
          dos superficies blancas mas. Con el shell en blanco, esas dos piezas
          no eran superficies —eran el fondo— y por eso la pagina se partia en
          dos mundos: cromo plano arriba y a la izquierda, tarjetas flotando en
          el resto. */}
      <div className="flex h-dvh bg-canvas print:block print:h-auto print:min-h-0 print:bg-white print:overflow-visible">
        <Sidebar mobileOpen={navOpen} onMobileOpenChange={setNavOpen} />

        {/* `overflow-hidden` sigue siendo a proposito: cada pagina decide su
            propia zona de scroll en vez de que el layout adivine un alto fijo. */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden print:block print:h-auto print:min-h-0 print:overflow-visible">
          {navHosts === 0 && <MobileTopBar />}

          <BreadcrumbLabelContext.Provider value={setDynamicLabel}>
            {/* El lienzo tintado. Las superficies de trabajo —tablas, paneles,
                tarjetas— flotan encima en blanco. Esa diferencia minima de
                valor es lo que las despega sin necesitar una sombra pesada. */}
            <div className="flex min-h-0 flex-1 flex-col px-3 pb-3 lg:px-4 lg:pb-3.5 print:block print:h-auto print:min-h-0 print:p-0 print:overflow-visible">
              <KeepAliveOutlet key={viewRegion ?? "home"} />
            </div>
          </BreadcrumbLabelContext.Provider>

          <div className="no-print print:hidden">
            <ReceiptStack />
          </div>

          <RegionViewNotice />
        </main>
      </div>
    </MobileNavContext.Provider>
  );
}
