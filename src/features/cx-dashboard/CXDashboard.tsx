import { useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { useRef } from "react";
import "./dashboard.css";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { AgentPerformance } from "./components/AgentPerformance";
import { CallDetails } from "./components/CallDetails";
import { KpiRow } from "./components/KpiRow";
import { TicketByState } from "./components/TicketByState";
import { TicketByCategory } from "./components/TicketByCategory";
import { TicketByStage } from "./components/TicketByStage";
import { TicketTrend } from "./components/TicketTrend";
import { dashboardApi, type DashboardResponse } from "../../api/dashboard";
import { DashboardContext } from "./dashboardContext";
import { useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import { useRegions } from "../../hooks/useRegions";
import { DashboardSkeleton } from "./components/DashboardSkeleton";
import { usePageChrome } from "../../layouts/usePageChrome";

/**
 * Tablero de operación.
 *
 * ------------------------------------------------------------------
 * LIENZO TINTADO, SUPERFICIE BLANCA
 * ------------------------------------------------------------------
 * Referencia: Center Quest (`public/image.png`). El fondo de página es un gris
 * muy claro y las tarjetas son blanco puro; esa diferencia mínima es lo que las
 * hace flotar sin necesitar una sombra pesada. Sobre blanco no había nada que
 * separar y por eso la versión anterior no llevaba sombra — sobre este lienzo
 * sí la hay, y trabaja.
 *
 * ------------------------------------------------------------------
 * LA VENTANA NO SE ELIGE
 * ------------------------------------------------------------------
 * El selector de periodo, el reloj y el distintivo de entorno se quitaron por
 * pedido. La ventana queda fija en 30 dias: es una CONSTANTE y no estado,
 * porque no hay nada que pueda cambiarla. Devolver el control es montar un
 * `Select` sobre `RANGE` y pasarlo a `useState` — las nueve cajas ya leen de
 * ahi, asi que no hay mas cableado que ese.
 *
 * ------------------------------------------------------------------
 * TODO A LA VISTA
 * ------------------------------------------------------------------
 * En escritorio la rejilla (`cx-board`) reparte el alto disponible: cifras arriba
 * y dos filas iguales de paneles en columnas 6/3/3. Ver `dashboard.css`.
 */

/** La ventana, en días. Ver «LA VENTANA NO SE ELIGE» arriba. */
const DIAS = 30;

export function CXDashboard() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const dashboard = useQuery({
    queryKey: ["dashboard", DIAS],
    queryFn: () => dashboardApi.get(DIAS),
  });
  const data: DashboardResponse | null = dashboard.data ?? null;
  // El error se mantiene mientras se reintenta y solo se limpia con un acierto, como antes.
  const error = dashboard.isError ? "No se pudo cargar el tablero" : null;
  const { refetch } = dashboard;
  // Viendo otra región, la señal va en la cabecera; se vuelve con el selector.
  const { viewing } = useRegions();
  const regionBadge = viewing ? (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill border border-warn/30 bg-warn/10 px-2.5 py-1 text-[11px] font-semibold leading-none text-warn max-sm:hidden">
      <Eye className="h-3.5 w-3.5" aria-hidden />
      Viendo {viewing.name}
    </span>
  ) : undefined;

  // Sin datos, el aviso va en línea; con datos previos en pantalla, basta el toast.
  useLoadErrorReceipt(data === null ? null : error, "cx-dashboard", () => void refetch());

  /* Lo que la barra de aplicación muestra cuando esta pantalla ya scrolleó. El
     ítem `danger` es el único que sobrevive al condensado, así que lleva lo
     único que exige una acción.

     `live` lo manda el servidor y NO se recompone sumando tramos: «abierto» y
     «vencido» se solapan, así que la suma contaba dos veces el mismo ticket. */
  usePageChrome({
    title: "Dashboard de operaciones",
    context: data
      ? [
          { text: `${data.counts.live} tickets vivos`, strong: true },
          { text: `${data.counts.overdue} fuera de plazo`, tone: "danger" as const },
        ]
      : [],
    scrollRoot: scrollRef,
  });

  if (error !== null && data === null) {
    return (
      <div className="cxhub" style={{ padding: "2px 3px" }}>
        <ModuleHeader title="Dashboard" badge={regionBadge} summary="Tablero de operaciones" />
        <ErrorRetry className="mt-4" onRetry={() => void refetch()}>
          {error}
        </ErrorRetry>
      </div>
    );
  }

  /* Mientras carga NO se pintan ceros. Un cero en un tablero de operación es la
     afirmación «no hay ninguno vencido», no un «todavía no se sabe», y durante
     ese medio segundo la pantalla estaría mintiendo sobre lo único que la
     persona vino a mirar. */
  if (data === null) {
    /* Mismo marco que el tablero cargado —cabecera y zona de scroll con su
       relleno y su separacion entre bandas— para que al llegar los datos las
       tarjetas se llenen en su sitio en vez de reemplazar una tabla. */
    return (
      <div className="cxhub" style={{ display: "flex", flexDirection: "column", height: "100%", minWidth: 0 }}>
        <ModuleHeader title="Dashboard" badge={regionBadge} summary="Cargando el tablero de operaciones…" />
        <div className="cx-scroll">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <DashboardContext.Provider value={data}>
    <div className="cxhub" style={{ display: "flex", flexDirection: "column", height: "100%", minWidth: 0 }}>
      <ModuleHeader
        title="Dashboard"
        badge={regionBadge}
        summary={`${data.counts.live} tickets vivos · ${data.counts.overdue} fuera de plazo · últimos ${DIAS} días`}
      />
      <div ref={scrollRef} className="cx-scroll">
        {/* El orden es el de lectura: cifras, evolución, plazo y estados; luego personas, temas y canales. */}
        <div className="cx-board">
          <KpiRow />
          <TicketTrend />
          <TicketByStage />
          <TicketByState />
          <AgentPerformance />
          <TicketByCategory />
          <CallDetails />
        </div>
      </div>
    </div>
    </DashboardContext.Provider>
  );
}
