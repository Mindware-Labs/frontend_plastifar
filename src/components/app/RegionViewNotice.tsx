import { Eye, X } from "lucide-react";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useNoticeInset } from "../../context/useReceipts";
import { useRegions } from "../../hooks/useRegions";
import { isRegionScopedPath } from "../../lib/regionScopedPaths";
import { Button } from "../ui/Button";

/**
 * Aviso flotante mientras un supervisor ve otra región (división Guatemala,
 * fase 4): mismo diseño que el de «volver al listado» (ReturnToOriginBanner),
 * en el tono ámbar de las alertas, y en todas las pantallas menos el dashboard,
 * que cabe sin scroll y lo señala en su cabecera para no quedar tapado.
 */
export function RegionViewNotice() {
  const { viewing, home, homeCode, canEditInView, switchTo } = useRegions();
  const { pathname } = useLocation();
  // Cerrarlo vale solo para la región que se está viendo: al entrar de nuevo vuelve a salir.
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  // Fuera de los módulos por región (roles, permisos, perfil) se trabaja en la propia: el aviso no aplica.
  const visible =
    viewing !== null &&
    homeCode !== null &&
    dismissedFor !== viewing.code &&
    pathname !== "/dashboard" &&
    isRegionScopedPath(pathname);
  // Los recibos suben para no quedar debajo del aviso.
  useNoticeInset(visible ? 84 : 0);
  if (!visible || !viewing || !homeCode) return null;

  const homeName = home?.name ?? homeCode;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-6 z-[70] flex justify-center px-4 no-print"
      role="region"
      aria-label={`Viendo ${viewing.name}`}
    >
      <div className="animate-plf-toast-in pointer-events-auto relative isolate grid w-full max-w-[460px] grid-cols-[2.25rem_minmax(0,1fr)_auto_2.25rem] items-center gap-x-3 overflow-hidden rounded-2xl border border-warn/30 bg-white/95 px-3.5 py-3 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.1),0_20px_44px_-14px_rgba(15,23,42,0.22)] backdrop-blur-md">
        <span aria-hidden className="absolute inset-0 -z-10 bg-warn/10" />
        <span className="flex h-9 w-9 shrink-0 items-center justify-center justify-self-center rounded-xl bg-warn/15 text-warn">
          <Eye className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="truncate font-heading text-[13px] font-semibold tracking-[-0.01em] text-zinc-900">
            Viendo {viewing.name}
          </p>
          <p className="truncate text-[11.5px] leading-snug text-warn">
            {canEditInView
              ? `Lo que crees o edites queda en ${viewing.name}.`
              : "Solo lectura: aquí no se puede cambiar nada."}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="primary"
          onClick={() => switchTo(homeCode)}
          title={`Volver a ${homeName}`}
          className="shrink-0 justify-self-center"
        >
          Volver a {homeCode}
        </Button>
        <button
          type="button"
          onClick={() => setDismissedFor(viewing.code)}
          aria-label="Cerrar aviso"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center justify-self-center rounded-xl text-warn/70 transition-colors hover:bg-warn/10 hover:text-warn"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
