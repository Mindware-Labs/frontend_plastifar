import { Bell, BellOff, X } from "lucide-react";
import { useState } from "react";
import { NotificationsModal } from "../../../components/app/NotificationsModal";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../components/shadcn/tooltip";
import { useHasOpenedNotifications, useNotifyPrefs } from "../../../hooks/useNotifyPrefs";
import { markNotificationsOpened } from "../../../lib/notifications";

/** Campana de avisos de correo nuevo; hasta que se abre por primera vez, invita a configurarlos. */
export function InboxAlertsButton() {
  const prefs = useNotifyPrefs();
  const hasOpenedAlerts = useHasOpenedNotifications();
  const [editingAlerts, setEditingAlerts] = useState(false);
  const alertsOn = prefs.sound || prefs.desktop;

  const openSettings = () => {
    markNotificationsOpened();
    setEditingAlerts(true);
  };

  return (
    <div className="relative">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={openSettings}
            aria-label="Avisos de correo nuevo"
            className={`relative flex h-8 w-8 items-center justify-center rounded-lg border bg-white shadow-2xs transition-all outline-none focus-visible:ring-2 focus-visible:ring-brand-red/20 active:scale-95 cursor-pointer ${
              !hasOpenedAlerts
                ? "border-brand-red/50 text-brand-red ring-2 ring-brand-red/15 hover:border-brand-red hover:bg-brand-red/[0.04]"
                : "border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900"
            }`}
          >
            {alertsOn ? (
              <Bell className="h-4 w-4 text-brand-red" />
            ) : (
              <BellOff className={`h-4 w-4 ${!hasOpenedAlerts ? "text-brand-red" : "text-zinc-400"}`} />
            )}

            {!hasOpenedAlerts && (
              <span className="absolute -top-1 -right-1 flex size-2.5 pointer-events-none">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-red opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-brand-red ring-2 ring-white" />
              </span>
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent>
          {!hasOpenedAlerts
            ? "Configura tus avisos de sonido y escritorio"
            : alertsOn
              ? "Avisos activados"
              : "Avisos desactivados"}
        </TooltipContent>
      </Tooltip>

      {!hasOpenedAlerts && <AlertsNudge onConfigure={openSettings} />}

      {editingAlerts && <NotificationsModal onClose={() => setEditingAlerts(false)} />}
    </div>
  );
}

/** Llamada de atención bajo la campana mientras el usuario nunca abrió la configuración. */
function AlertsNudge({ onConfigure }: { onConfigure: () => void }) {
  return (
    <div className="group absolute right-0 top-full mt-2.5 z-30 w-72 max-sm:z-10 rounded-xl border border-brand-red/25 bg-white shadow-[0_10px_28px_rgba(228,0,43,0.14)] animate-in fade-in slide-in-from-top-2 duration-200 hover:border-brand-red/40 transition-all">
      <div className="absolute -top-1.5 right-3 size-3 rotate-45 border-t border-l border-brand-red/25 bg-white" />

      {/* Boton de verdad: se llega con Tab y se activa con Enter, no solo con el raton. */}
      <button
        type="button"
        onClick={onConfigure}
        className="relative block w-full cursor-pointer rounded-xl p-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-red/30"
      >
        <div className="flex items-center gap-2 pr-6">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-brand-red/10 text-brand-red">
            <Bell className="size-3.5" />
          </span>
          <span className="font-heading text-[12px] font-bold text-ink">¡Activa tus avisos!</span>
        </div>

        <p className="mt-1.5 text-[11.5px] leading-relaxed text-zinc-600">
          Entérate al instante con <strong>sonido</strong> y <strong>alertas de escritorio</strong> cuando lleguen nuevos
          correos o se te asignen tickets.
        </p>

        <div className="mt-2.5 flex items-center justify-between border-t border-zinc-100 pt-2 text-[11px] font-semibold text-brand-red">
          <span>Configurar ahora</span>
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={() => markNotificationsOpened()}
        aria-label="Cerrar sugerencia"
        title="Cerrar sugerencia"
        className="absolute right-2.5 top-2.5 flex size-5 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}
