import { MODULE_HEADER_SYMMETRIC_BAND_CLASS, MODULE_HEADER_TITLE_GUTTER_CLASS } from "../app/ModuleHeader";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "../shadcn/resizable";

/**
 * Marcador de carga.
 *
 * ------------------------------------------------------------------
 * POR QUÉ ESTO Y NO UN SPINNER
 * ------------------------------------------------------------------
 * Un spinner dice «esperá» y nada más: la pantalla queda en blanco, el layout
 * salta cuando llegan los datos, y la persona no sabe si lo que viene son tres
 * filas o cincuenta. Un esqueleto ocupa el sitio EXACTO del contenido que va a
 * llegar, así que el salto no existe y la espera se lee como «ya casi» en vez
 * de como «algo se colgó».
 *
 * ------------------------------------------------------------------
 * EL BRILLO SE APAGA SOLO
 * ------------------------------------------------------------------
 * La animación vive en CSS (`plf-shimmer`) y `prefers-reduced-motion` la
 * detiene dejando el bloque gris quieto. Un esqueleto que sigue latiendo
 * cuando el sistema pidió menos movimiento es exactamente el tipo de animación
 * que marea a quien la desactivó a propósito.
 */
export function Skeleton({
  className = "",
  /** Lo que este bloque va a ser cuando cargue. Sólo para lectores de pantalla. */
  label,
  /** Desfase del brillo, en milisegundos. Ver `TableSkeleton`. */
  delay = 0,
}: {
  className?: string;
  label?: string;
  delay?: number;
}) {
  return (
    <span
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "status" : undefined}
      className={`plf-skeleton block rounded-edge bg-fill ${className}`}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    />
  );
}

/* -------------------------------------------------------------------------- */

/**
 * El esqueleto de una tabla de listado.
 *
 * Reproduce la cabecera y `rows` filas con la misma altura y los mismos filetes
 * que `DataTable`, para que al llegar los datos nada se mueva de sitio.
 */
export function TableSkeleton({
  rows = 8,
  columns = 6,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div role="status" aria-label="Cargando resultados">
      <div className="flex items-center gap-4 border-b border-line px-4 py-3">
        {Array.from({ length: columns }).map((_, column) => (
          <Skeleton key={column} className="h-2.5 flex-1" />
        ))}
      </div>

      {/* El desfase por fila y columna hace que el brillo recorra la tabla en
          diagonal en vez de latir todo junto, que se lee como un parpadeo. Se
          corta a los 480 ms: mas alla, las ultimas filas empiezan a brillar
          cuando los datos ya llegaron. */}
      {Array.from({ length: rows }).map((_, row) => (
        <div
          key={row}
          className="flex items-center gap-4 border-b border-line-soft px-4 py-3.5 last:border-0"
        >
          {Array.from({ length: columns }).map((_, column) => (
            <span key={column} className="flex-1">
              <Skeleton
                className="h-3.5"
                delay={Math.min(row * 60 + column * 25, 480)}
              />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Esqueleto simétrico de la cuadrícula de tickets (3×3 por defecto).
 * Reproduce las zonas de cada tarjeta, con el mismo alto, para evitar cualquier salto de layout.
 */
export function TicketCardsSkeleton({
  count = 9,
  compact = false,
  label = "Cargando tickets",
}: {
  count?: number;
  compact?: boolean;
  label?: string;
}) {
  if (compact) {
    return (
      <div role="status" aria-label={label} className="grid grid-cols-1 gap-2.5">
        {Array.from({ length: Math.min(count, 5) }).map((_, i) => {
          const baseDelay = Math.min(i * 60, 300);
          return (
            <div key={i} className="flex flex-col rounded-card border border-line bg-white p-3.5 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-7 w-24 rounded-[6px]" delay={baseDelay} />
                <Skeleton className="h-5 w-20 rounded-[6px]" delay={baseDelay + 20} />
              </div>
              <div className="mt-2.5 flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-full rounded" delay={baseDelay + 40} />
                <Skeleton className="h-3.5 w-[60%] rounded" delay={baseDelay + 55} />
              </div>
              <Skeleton className="mt-3 h-3 w-[55%] rounded" delay={baseDelay + 70} />
              <div className="mt-2.5 flex gap-1.5">
                <Skeleton className="h-7 w-24 rounded-edge" delay={baseDelay + 85} />
                <Skeleton className="h-7 w-28 rounded-edge" delay={baseDelay + 100} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line-soft pt-2.5">
                <div className="flex h-6 items-center gap-2">
                  <Skeleton className="size-5 rounded-full" delay={baseDelay + 115} />
                  <Skeleton className="h-3 w-24 rounded" delay={baseDelay + 125} />
                </div>
                <Skeleton className="h-3 w-16 rounded" delay={baseDelay + 135} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label={label}
      className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 auto-rows-fr"
    >
      {Array.from({ length: count }).map((_, i) => {
        const row = Math.floor(i / 3);
        const col = i % 3;
        const baseDelay = Math.min(row * 75 + col * 40, 420);
        return (
          <div
            key={i}
            className="flex flex-col justify-between rounded-card border border-line bg-white p-4 shadow-card"
          >
            {/* Cabecera: código, sede en el eje y estado, como la tarjeta real */}
            <div className="grid h-6 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
              <Skeleton className="h-5 w-24 rounded-[6px]" delay={baseDelay} />
              <Skeleton className="h-3 w-28 rounded" delay={baseDelay + 20} />
              <div className="flex justify-end">
                <Skeleton className="h-5 w-20 rounded-[6px]" delay={baseDelay + 40} />
              </div>
            </div>

            {/* Asunto: una sola línea centrada */}
            <div className="mt-2.5 flex h-5 items-center justify-center">
              <Skeleton className="h-3.5 w-[72%] rounded" delay={baseDelay + 60} />
            </div>

            {/* Bloque de cliente y cuatro mosaicos espejo */}
            <div className="mt-3 flex flex-col gap-2">
              <div className="grid h-9 w-full grid-cols-[4.5rem_minmax(0,1fr)_4.5rem] items-center gap-2 rounded-edge bg-canvas/80 px-2.5 ring-1 ring-inset ring-line-soft">
                <Skeleton className="h-2.5 w-11 rounded" delay={baseDelay + 80} />
                <div className="flex justify-center">
                  <Skeleton className="h-3 w-40 max-w-full rounded" delay={baseDelay + 95} />
                </div>
                <div className="flex justify-end">
                  <Skeleton className="h-5 w-14 rounded-[6px]" delay={baseDelay + 110} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[0, 1, 2, 3].map((tile) => {
                  const end = tile % 2 === 1;
                  return (
                    <div
                      key={tile}
                      className={`flex h-12 items-center gap-2.5 rounded-edge bg-canvas/60 px-2.5 ring-1 ring-inset ring-line-soft ${end ? "flex-row-reverse" : ""}`}
                    >
                      <Skeleton className="size-7 shrink-0 rounded-[8px]" delay={baseDelay + 120 + tile * 12} />
                      <div className={`flex flex-1 flex-col gap-1 ${end ? "items-end" : "items-start"}`}>
                        <Skeleton className="h-2.5 w-16 rounded" delay={baseDelay + 130 + tile * 12} />
                        <Skeleton className="h-3.5 w-24 rounded" delay={baseDelay + 140 + tile * 12} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pie anclado: avatar y nombre a un lado, marca de tiempo al otro */}
            <div className="mt-auto flex h-9 items-end justify-between gap-3">
              <div className="flex h-6 items-center gap-2">
                <Skeleton className="size-5 rounded-full" delay={baseDelay + 170} />
                <Skeleton className="h-3 w-24 rounded" delay={baseDelay + 180} />
              </div>
              <div className="flex h-6 items-center gap-2">
                <Skeleton className="h-3 w-16 rounded" delay={baseDelay + 185} />
                <Skeleton className="size-5 rounded-full" delay={baseDelay + 190} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Lista de conversaciones en la bandeja (columna izquierda). */
export function InboxListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Cargando conversaciones" className="flex flex-col gap-1 p-3 pt-0 overflow-hidden">
      {Array.from({ length: rows }).map((_, row) => (
        <div
          key={row}
          className="flex gap-2.5 rounded-lg border border-transparent px-2.5 py-2.5"
        >
          <Skeleton className="mt-0.5 size-4 shrink-0 rounded-full" delay={row * 40} />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3 w-[42%]" delay={row * 40 + 20} />
              <Skeleton className="h-2.5 w-10 shrink-0" delay={row * 40 + 30} />
            </div>
            <Skeleton className="h-3 w-[88%]" delay={row * 40 + 50} />
            <Skeleton className="h-2.5 w-[65%]" delay={row * 40 + 70} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Panel de lectura mientras llega el hilo seleccionado. */
export function MailReadingPaneSkeleton() {
  return (
    <div role="status" aria-label="Cargando mensaje" className="flex h-full flex-col overflow-hidden p-6">
      <div className="space-y-3 border-b border-line pb-5">
        <Skeleton className="h-5 w-[70%]" />
        <Skeleton className="h-3 w-[45%]" />
        <Skeleton className="h-3 w-[32%]" delay={80} />
      </div>
      <div className="mt-6 space-y-3 flex-1 overflow-hidden">
        {Array.from({ length: 6 }).map((_, row) => (
          <Skeleton key={row} className="h-3 w-full" delay={120 + row * 45} />
        ))}
        <Skeleton className="h-3 w-[80%]" delay={400} />
      </div>
    </div>
  );
}

/**
 * Esqueleto ejecutivo de alta fidelidad para la ficha de ticket.
 *
 * Mantiene la arquitectura exacta de ModuleHeader, métricas superiores y
 * tarjetas de contenido para evitar el Cumulative Layout Shift (CLS) y
 * brindar una transición de carga elegante, continua y de grado premium.
 */
export function TicketDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando ticket"
      className="flex min-h-0 flex-1 flex-col overflow-hidden select-none"
    >
      {/* 1. Header estructural idéntico a ModuleHeader para 0 saltos de layout */}
      <div className="shrink-0 border-b border-zinc-200/80 -mx-3 lg:-mx-4 px-3 lg:px-4 mb-3 py-2 lg:h-14 lg:py-0 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 gap-y-2 lg:gap-x-4">
        <div className="flex min-w-0 flex-1 items-center gap-x-3 lg:flex-none">
          {/* Hamburguesa (bajo lg) y botón volver */}
          <Skeleton className="-ml-1 -mr-0.5 size-8 shrink-0 rounded-full lg:hidden" />
          <div className="h-8 w-8 rounded-lg border border-zinc-200/90 bg-white shadow-2xs flex items-center justify-center p-2">
            <Skeleton className="h-3.5 w-3.5 rounded" />
          </div>

          {/* Código de ticket + badges */}
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-24 rounded-md" />
            <Skeleton className="h-5 w-20 rounded-full max-sm:hidden" delay={60} />
            <Skeleton className="h-5 w-16 rounded-full max-sm:hidden" delay={120} />
          </div>

          <span aria-hidden className="hidden h-4 w-px bg-zinc-200/90 lg:inline-block" />

          {/* Tira de pestañas */}
          <div className="hidden lg:flex items-center gap-1.5">
            <Skeleton className="h-6 w-14 rounded-md" delay={140} />
            <Skeleton className="h-6 w-24 rounded-md" delay={180} />
            <Skeleton className="h-6 w-18 rounded-md" delay={220} />
            <Skeleton className="h-6 w-24 rounded-md" delay={260} />
            <Skeleton className="h-6 w-20 rounded-md" delay={300} />
          </div>
        </div>

        {/* Acciones superiores derechas */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-14 lg:w-20 rounded-lg" delay={100} />
          <Skeleton className="h-8 w-9 sm:w-28 rounded-lg" delay={160} />
        </div>

        {/* Bajo lg las pestañas van en su propia fila, como en ModuleHeader con stackBelowLg */}
        <div className="basis-full lg:hidden">
          <Skeleton className="h-11 w-full rounded-lg sm:h-8 sm:w-[26rem] sm:max-w-full" delay={140} />
        </div>
      </div>

      {/* 2. Zona de contenido con scroll vertical asegurado */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-8">
        <div className="pt-2 pr-3 lg:pr-4 max-sm:pr-0">
          <div className="mb-2 flex gap-1.5 sm:hidden">
            <Skeleton className="h-5 w-20 rounded-full" delay={60} />
            <Skeleton className="h-5 w-16 rounded-full" delay={120} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Asunto */}
            <div className={`min-w-0 max-w-full lg:max-w-2xl ${MODULE_HEADER_TITLE_GUTTER_CLASS} max-sm:pl-0`}>
              <Skeleton className="h-6 w-80 max-w-full rounded-md" delay={80} />
            </div>

            {/* Metadatos (creado por...) */}
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-44 rounded-md" delay={120} />
            </div>
          </div>
        </div>

        {/* 3. Rejilla ejecutiva de tarjetas y métricas */}
        <div className="mt-3.5 mx-auto max-w-6xl space-y-3.5">
          {/* Métricas rápidas superiores (4 tarjetas SaaS) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-card border border-zinc-200/80 bg-white p-3 shadow-2xs space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="h-2.5 w-14 rounded" delay={i * 40} />
                  <Skeleton className="size-2 rounded-full" delay={i * 40} />
                </div>
                <Skeleton className="h-4 w-20 rounded" delay={i * 40 + 60} />
                <Skeleton className="h-2 w-28 rounded" delay={i * 40 + 100} />
              </div>
            ))}
          </div>

          {/* Contenido en 2 columnas: Ficha principal + Panel lateral de tiempos */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            {/* Columna izquierda (2 cols): Datos del solicitante, descripción y detalle */}
            <div className="lg:col-span-2 space-y-3.5">
              {/* Tarjeta Solicitante / Cliente */}
              <div className="rounded-card border border-zinc-200/80 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Skeleton className="size-4 rounded" delay={100} />
                    <Skeleton className="h-3 w-28 rounded" delay={120} />
                  </div>
                  <Skeleton className="h-3 w-16 rounded" delay={140} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <Skeleton className="h-2 w-16 mb-1.5" delay={160} />
                    <Skeleton className="h-3.5 w-24" delay={180} />
                  </div>
                  <div>
                    <Skeleton className="h-2 w-16 mb-1.5" delay={200} />
                    <Skeleton className="h-3.5 w-32" delay={220} />
                  </div>
                  <div>
                    <Skeleton className="h-2 w-16 mb-1.5" delay={240} />
                    <Skeleton className="h-3.5 w-20" delay={260} />
                  </div>
                </div>
              </div>

              {/* Tarjeta Descripción del caso */}
              <div className="rounded-card border border-zinc-200/80 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 border-b border-zinc-100 pb-2.5">
                  <Skeleton className="size-4 rounded" delay={200} />
                  <Skeleton className="h-3 w-32 rounded" delay={220} />
                </div>
                <div className="space-y-2 pt-1">
                  <Skeleton className="h-3 w-full" delay={240} />
                  <Skeleton className="h-3 w-[94%]" delay={270} />
                  <Skeleton className="h-3 w-[82%]" delay={300} />
                  <Skeleton className="h-3 w-[88%]" delay={330} />
                </div>
              </div>

              {/* Tarjeta Productos vinculados */}
              <div className="rounded-card border border-zinc-200/80 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Skeleton className="size-4 rounded" delay={280} />
                    <Skeleton className="h-3 w-36 rounded" delay={300} />
                  </div>
                  <Skeleton className="h-4 w-12 rounded-md" delay={320} />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-9 w-full rounded-lg" delay={340} />
                  <Skeleton className="h-9 w-full rounded-lg" delay={380} />
                </div>
              </div>
            </div>

            {/* Columna derecha (1 col): SLA y seguimiento */}
            <div className="space-y-3.5">
              <div className="rounded-card border border-zinc-200/80 bg-white p-4 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                  <Skeleton className="h-3 w-24 rounded" delay={150} />
                  <Skeleton className="size-3.5 rounded" delay={170} />
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-4 w-32 rounded" delay={190} />
                  <Skeleton className="h-2 w-full rounded-full" delay={220} />
                  <div className="flex justify-between">
                    <Skeleton className="h-2 w-16" delay={250} />
                    <Skeleton className="h-2 w-12" delay={280} />
                  </div>
                </div>
              </div>

              <div className="rounded-card border border-zinc-200/80 bg-white p-4 shadow-2xs space-y-3">
                <div className="border-b border-zinc-100 pb-2">
                  <Skeleton className="h-3 w-28 rounded" delay={260} />
                </div>
                <div className="space-y-2.5">
                  <Skeleton className="h-7 w-full rounded-lg" delay={300} />
                  <Skeleton className="h-7 w-full rounded-lg" delay={340} />
                  <Skeleton className="h-7 w-full rounded-lg" delay={380} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Esqueleto de la ficha de un colaborador, con la misma arquitectura que la
 * ficha de ticket: cabecera con botón volver y pestañas, y debajo el resumen
 * (métricas + rejilla 2/3 · 1/3) o, en «Accesos», las dos tablas.
 */
export function StaffDetailSkeleton({ section = "datos" }: { section?: "datos" | "accesos" | "actividad" }) {
  const cardHead = (delay: number, width = "w-28") => (
    <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/50 px-4 py-2.5">
      <div className="flex items-center gap-2">
        <Skeleton className="size-4 rounded" delay={delay} />
        <Skeleton className={`h-3 ${width} rounded`} delay={delay + 20} />
      </div>
      <Skeleton className="h-3 w-14 rounded" delay={delay + 40} />
    </div>
  );
  const rows = (count: number, delay: number) => (
    <div className="divide-y divide-zinc-100 px-4 py-1">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-3 py-2.5">
          <Skeleton className="h-3 w-20 rounded" delay={delay + i * 40} />
          <Skeleton className="h-3 w-32 rounded" delay={delay + i * 40 + 20} />
        </div>
      ))}
    </div>
  );
  const card = "overflow-hidden rounded-card border border-line bg-white shadow-card";

  return (
    <div
      role="status"
      aria-label="Cargando colaborador"
      className="flex min-h-0 flex-1 flex-col overflow-hidden select-none"
    >
      {/* Cabecera idéntica a ModuleHeader */}
      <div className="shrink-0 border-b border-zinc-200/80 -mx-3 lg:-mx-4 px-3 lg:px-4 mb-3 h-14 flex items-center justify-between gap-x-4">
        <div className="flex shrink-0 items-center gap-x-3">
          <div className="h-8 w-8 rounded-lg border border-zinc-200/90 bg-white shadow-2xs flex items-center justify-center p-2">
            <Skeleton className="h-3.5 w-3.5 rounded" />
          </div>
          <Skeleton className="h-5 w-40 rounded-md" />
          <span aria-hidden className="hidden h-4 w-px bg-zinc-200/90 sm:inline-block" />
          <div className="hidden md:flex items-center gap-1.5">
            <Skeleton className="h-6 w-14 rounded-md" delay={140} />
            <Skeleton className="h-6 w-18 rounded-md" delay={180} />
            <Skeleton className="h-6 w-20 rounded-md" delay={220} />
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-8">
        {section === "datos" ? (
          <div className="mt-3.5 mx-auto max-w-6xl space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-card border border-zinc-200/80 bg-white p-3 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-2.5 w-16 rounded" delay={i * 40} />
                    <Skeleton className="size-2 rounded-full" delay={i * 40} />
                  </div>
                  <Skeleton className="h-4 w-24 rounded" delay={i * 40 + 60} />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              <div className="lg:col-span-2 space-y-3.5">
                <div className={card}>
                  {cardHead(100, "w-32")}
                  <div className="flex items-center gap-3 border-b border-zinc-100 px-4 py-3">
                    <Skeleton className="size-9 rounded-full" delay={140} />
                    <div className="space-y-1.5">
                      <Skeleton className="h-3.5 w-40 rounded" delay={160} />
                      <Skeleton className="h-2.5 w-28 rounded" delay={180} />
                    </div>
                  </div>
                  {rows(2, 200)}
                </div>
                <div className={card}>
                  {cardHead(220, "w-44")}
                  <div className="divide-y divide-zinc-100 px-4 py-1">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center justify-between gap-3 py-2">
                        <div className="flex items-center gap-2.5">
                          <Skeleton className="size-6 rounded-md" delay={260 + i * 40} />
                          <div className="space-y-1.5">
                            <Skeleton className="h-3 w-36 rounded" delay={280 + i * 40} />
                            <Skeleton className="h-2.5 w-24 rounded" delay={300 + i * 40} />
                          </div>
                        </div>
                        <Skeleton className="h-5 w-16 rounded-md" delay={320 + i * 40} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className={card}>
                  {cardHead(150, "w-16")}
                  {rows(3, 180)}
                </div>
                <div className={card}>
                  {cardHead(220, "w-16")}
                  {rows(2, 250)}
                </div>
                <div className={card}>
                  {cardHead(280, "w-36")}
                  <div className="grid grid-cols-3 gap-2 p-3.5">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full rounded-lg" delay={320 + i * 40} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : section === "accesos" ? (
          <div className="mt-3.5 mx-auto max-w-6xl space-y-3.5">
            <div className={card}>
              <TableSkeleton rows={3} columns={6} />
            </div>
            <div className={card}>
              <TableSkeleton rows={6} columns={3} />
            </div>
          </div>
        ) : (
          <div className="mt-3.5 mx-auto max-w-6xl space-y-3.5">
            <div className="flex justify-between items-center">
              <Skeleton className="h-8 w-64 rounded-lg" delay={80} />
              <Skeleton className="h-8 w-48 rounded-lg" delay={120} />
            </div>
            <div className={card}>
              <div className="divide-y divide-zinc-100 p-4 space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex gap-3 pt-3 first:pt-0">
                    <Skeleton className="size-8 shrink-0 rounded-lg" delay={i * 40} />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <Skeleton className="h-4 w-36 rounded" delay={i * 40 + 20} />
                        <Skeleton className="h-3 w-24 rounded" delay={i * 40 + 40} />
                      </div>
                      <Skeleton className="h-3 w-3/4 rounded" delay={i * 40 + 60} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Esqueleto de la ficha de cliente (misma arquitectura que la pestaña Datos). */
export function ClientDetailSkeleton({
  section = "datos",
}: {
  section?: "datos" | "actividad" | "contactos" | "historial";
}) {
  const cardHead = (delay: number, width = "w-28") => (
    <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/50 px-4 py-2.5">
      <div className="flex items-center gap-2">
        <Skeleton className="size-4 rounded" delay={delay} />
        <Skeleton className={`h-3 ${width} rounded`} delay={delay + 20} />
      </div>
      <Skeleton className="h-3 w-14 rounded" delay={delay + 40} />
    </div>
  );
  const rows = (count: number, delay: number) => (
    <div className="divide-y divide-zinc-100 px-4 py-1">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-3 py-2.5">
          <Skeleton className="h-3 w-20 rounded" delay={delay + i * 40} />
          <Skeleton className="h-3 w-32 rounded" delay={delay + i * 40 + 20} />
        </div>
      ))}
    </div>
  );
  const card = "overflow-hidden rounded-card border border-line bg-white shadow-card";
  const listPanel = (
    <div className={`${card} mt-3.5`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 px-3 py-2.5">
        <Skeleton className="h-8 w-[260px] rounded-lg" delay={80} />
        <Skeleton className="h-8 w-32 rounded-lg" delay={120} />
      </div>
      <TableSkeleton rows={8} columns={7} />
      <div className="flex items-center justify-between border-t border-zinc-100 px-3 py-2.5">
        <Skeleton className="h-3 w-24 rounded" delay={200} />
        <Skeleton className="h-8 w-48 rounded-lg" delay={220} />
      </div>
    </div>
  );

  return (
    <div
      role="status"
      aria-label="Cargando cliente"
      className="flex min-h-0 flex-1 flex-col overflow-hidden select-none"
    >
      <div className="mb-3 flex h-14 shrink-0 items-center justify-between gap-x-4 border-b border-zinc-200/80 -mx-3 px-3 lg:-mx-4 lg:px-4">
        <div className="flex shrink-0 items-center gap-x-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200/90 bg-white p-2 shadow-2xs">
            <Skeleton className="h-3.5 w-3.5 rounded" />
          </div>
          <Skeleton className="h-5 w-44 rounded-md" />
          <span aria-hidden className="hidden h-4 w-px bg-zinc-200/90 sm:inline-block" />
          <div className="hidden items-center gap-1.5 md:flex">
            <Skeleton className="h-6 w-14 rounded-md" delay={140} />
            <Skeleton className="h-6 w-16 rounded-md" delay={180} />
          </div>
        </div>
        <Skeleton className="hidden h-8 w-28 rounded-lg sm:block" delay={200} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <div className={`w-full min-w-0 ${MODULE_HEADER_SYMMETRIC_BAND_CLASS}`}>
          {section === "datos" ? (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="space-y-2.5 rounded-card border border-zinc-200/80 bg-white p-3 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-2.5 w-16 rounded" delay={i * 40} />
                      <Skeleton className="size-2 rounded-full" delay={i * 40} />
                    </div>
                    <Skeleton className="h-4 w-24 rounded" delay={i * 40 + 60} />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
                <div className="space-y-3.5 lg:col-span-2">
                  <div className={card}>
                    {cardHead(100, "w-40")}
                    {rows(4, 160)}
                  </div>
                  <div className={card}>
                    {cardHead(220, "w-48")}
                    {rows(4, 260)}
                  </div>
                </div>
                <div className="space-y-3.5">
                  <div className={card}>
                    {cardHead(150, "w-28")}
                    {rows(3, 180)}
                  </div>
                  <div className={card}>
                    {cardHead(220, "w-32")}
                    <div className="space-y-2 p-3.5">
                      {Array.from({ length: 2 }).map((_, i) => (
                        <Skeleton key={i} className="h-10 w-full rounded-lg" delay={280 + i * 40} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            listPanel
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Esqueleto de la ficha de tarea (misma arquitectura que ticket: header, métricas, rejilla).
 */
export function TaskDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando tarea"
      className="flex min-h-0 flex-1 flex-col overflow-hidden select-none"
    >
      <div className="shrink-0 border-b border-zinc-200/80 -mx-3 lg:-mx-4 px-3 lg:px-4 mb-3 py-2 lg:h-14 lg:py-0 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 gap-y-2 lg:gap-x-4">
        <div className="flex min-w-0 flex-1 items-center gap-x-3 lg:flex-none">
          <Skeleton className="-ml-1 -mr-0.5 size-8 shrink-0 rounded-full lg:hidden" />
          <div className="h-8 w-8 rounded-lg border border-zinc-200/90 bg-white shadow-2xs flex items-center justify-center p-2">
            <Skeleton className="h-3.5 w-3.5 rounded" />
          </div>

          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-24 rounded-md" />
            <Skeleton className="h-5 w-20 rounded-full max-sm:hidden" delay={60} />
            <Skeleton className="h-5 w-16 rounded-full max-sm:hidden" delay={120} />
          </div>

          <span aria-hidden className="hidden h-4 w-px bg-zinc-200/90 lg:inline-block" />

          <div className="hidden lg:flex items-center gap-1.5">
            <Skeleton className="h-6 w-14 rounded-md" delay={140} />
            <Skeleton className="h-6 w-24 rounded-md" delay={180} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-9 lg:w-24 rounded-lg" delay={100} />
          <Skeleton className="h-8 w-9 sm:w-28 rounded-lg" delay={160} />
        </div>

        {/* Bajo lg las pestañas van en su propia fila, como en ModuleHeader con stackBelowLg */}
        <div className="basis-full lg:hidden">
          <Skeleton className="h-11 w-full rounded-lg sm:h-8 sm:w-[26rem] sm:max-w-full" delay={140} />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-8">
        <div className="mx-auto w-full max-w-6xl">
          <div className="pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 max-w-full lg:max-w-2xl">
                <Skeleton className="h-6 w-80 max-w-full rounded-md" delay={80} />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-52 rounded-md" delay={120} />
              </div>
            </div>
          </div>

          <div className="mt-3.5 space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-card border border-zinc-200/80 bg-white p-3 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-2.5 w-14 rounded" delay={i * 40} />
                    <Skeleton className="size-2 rounded-full" delay={i * 40} />
                  </div>
                  <Skeleton className="h-4 w-20 rounded" delay={i * 40 + 60} />
                  <Skeleton className="h-2 w-28 rounded" delay={i * 40 + 100} />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              <div className="lg:col-span-2 space-y-3.5">
                <div className="rounded-card border border-zinc-200/80 bg-white p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Skeleton className="size-4 rounded" delay={100} />
                      <Skeleton className="h-3 w-36 rounded" delay={120} />
                    </div>
                    <Skeleton className="h-6 w-24 rounded-md" delay={140} />
                  </div>
                  <div className="space-y-0 divide-y divide-zinc-100">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="flex items-center justify-between py-2.5">
                        <Skeleton className="h-3 w-24 rounded" delay={160 + i * 35} />
                        <Skeleton className="h-3 w-32 rounded" delay={180 + i * 35} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-card border border-zinc-200/80 bg-white p-4 shadow-2xs space-y-3">
                  <div className="flex items-center gap-2 border-b border-zinc-100 pb-2.5">
                    <Skeleton className="size-4 rounded" delay={200} />
                    <Skeleton className="h-3 w-28 rounded" delay={220} />
                  </div>
                  <div className="space-y-2 pt-1">
                    <Skeleton className="h-3 w-full" delay={240} />
                    <Skeleton className="h-3 w-[94%]" delay={270} />
                    <Skeleton className="h-3 w-[82%]" delay={300} />
                    <Skeleton className="h-3 w-[88%]" delay={330} />
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="rounded-card border border-zinc-200/80 bg-white p-4 shadow-2xs space-y-3.5">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                    <Skeleton className="h-3 w-32 rounded" delay={150} />
                    <Skeleton className="size-3.5 rounded" delay={170} />
                  </div>
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-full rounded" delay={190} />
                    <Skeleton className="h-4 w-[88%] rounded" delay={220} />
                    <Skeleton className="h-4 w-[92%] rounded" delay={250} />
                  </div>
                </div>

                <div className="rounded-card border border-zinc-200/80 bg-white p-4 shadow-2xs space-y-3">
                  <div className="border-b border-zinc-100 pb-2">
                    <Skeleton className="h-3 w-28 rounded" delay={260} />
                  </div>
                  <div className="space-y-2.5">
                    <Skeleton className="h-7 w-full rounded-lg" delay={300} />
                    <Skeleton className="h-7 w-full rounded-lg" delay={340} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Esqueleto para la pestaña de tareas de un ticket.
 */
export function TicketTasksSkeleton() {
  return (
    <div role="status" aria-label="Cargando tareas" className="space-y-2.5 select-none">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-card border border-zinc-200/80 bg-white p-3.5 shadow-2xs"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Skeleton className="size-4 shrink-0 rounded" delay={i * 40} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-[50%] rounded" delay={i * 40 + 40} />
              <div className="flex items-center gap-2">
                <Skeleton className="h-2.5 w-24 rounded" delay={i * 40 + 80} />
                <Skeleton className="h-2.5 w-16 rounded" delay={i * 40 + 100} />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="h-5 w-20 rounded-full" delay={i * 40 + 60} />
            <Skeleton className="size-6 rounded-md" delay={i * 40 + 80} />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Esqueleto para la pestaña de formularios asociados a un ticket.
 */
export function TicketFormsSkeleton() {
  return (
    <div role="status" aria-label="Cargando formularios" className="space-y-4 select-none">
      {/* Tira de sub-pestañas de formularios */}
      <div className="flex items-center gap-2 border-b border-zinc-200/80 pb-2">
        <Skeleton className="h-8 w-44 rounded-lg" delay={40} />
        <Skeleton className="h-8 w-36 rounded-lg" delay={80} />
        <Skeleton className="h-8 w-40 rounded-lg" delay={120} />
      </div>

      {/* Cabecera del formulario activo con código, título y botones de acción */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-white p-4 shadow-2xs">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-20 rounded" delay={100} />
            <Skeleton className="h-5 w-44 rounded" delay={140} />
            <Skeleton className="h-5 w-16 rounded-full" delay={180} />
          </div>
          <Skeleton className="h-2.5 w-64 rounded" delay={200} />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-36 rounded-lg" delay={160} />
          <Skeleton className="h-8 w-28 rounded-lg" delay={200} />
          <Skeleton className="h-8 w-24 rounded-lg" delay={240} />
        </div>
      </div>

      {/* 4 Métricas rápidas del formulario */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 space-y-2">
            <Skeleton className="h-2.5 w-20 rounded" delay={i * 40 + 100} />
            <Skeleton className="h-4 w-28 rounded" delay={i * 40 + 140} />
            <Skeleton className="h-2 w-32 rounded" delay={i * 40 + 180} />
          </div>
        ))}
      </div>

      {/* Tarjeta de detalles del formulario */}
      <div className="rounded-card border border-zinc-200/80 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <Skeleton className="h-3.5 w-40 rounded" delay={220} />
          <Skeleton className="h-3 w-24 rounded" delay={250} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-2 w-20 rounded" delay={i * 40 + 260} />
              <Skeleton className="h-3.5 w-32 rounded" delay={i * 40 + 300} />
            </div>
          ))}
        </div>
        <div className="pt-2 space-y-2">
          <Skeleton className="h-12 w-full rounded-lg" delay={340} />
          <Skeleton className="h-12 w-full rounded-lg" delay={380} />
        </div>
      </div>
    </div>
  );
}

/**
 * Esqueleto para la tabla del plan de acción de calidad (HCA).
 */
export function ActionPlanTableSkeleton() {
  return (
    <div role="status" aria-label="Cargando plan de acción" className="divide-y divide-zinc-100 select-none">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between p-3 gap-4">
          <div className="min-w-0 flex-[1.4] space-y-1.5">
            <Skeleton className="h-3.5 w-full max-w-xs rounded" delay={i * 50} />
            <Skeleton className="h-2.5 w-full max-w-[10rem] rounded" delay={i * 50 + 40} />
          </div>
          <Skeleton className="h-3 w-28 shrink-0 rounded" delay={i * 50 + 60} />
          <Skeleton className="h-3 w-24 shrink-0 rounded" delay={i * 50 + 80} />
          <Skeleton className="h-5 w-20 shrink-0 rounded-full" delay={i * 50 + 100} />
        </div>
      ))}
    </div>
  );
}

/**
 * Esqueleto compartido para drawers de resumen (reclamación, discrepancia, HCA, retiro).
 */
export function EnterpriseFormExecutiveSummarySkeleton() {
  return (
    <div role="status" aria-label="Cargando resumen" className="space-y-4 pb-2 select-none">
      <div className="rounded-xl border border-zinc-200/90 bg-white p-4.5 shadow-2xs">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-4 w-52 max-w-full shrink-0 rounded" />
            <Skeleton className="h-5 w-16 shrink-0 rounded-full" delay={40} />
          </div>
          <Skeleton className="h-3 w-full max-w-lg rounded" delay={80} />
          <Skeleton className="h-3 w-full max-w-sm rounded" delay={100} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 space-y-2"
          >
            <Skeleton className="h-2.5 w-20 shrink-0 rounded" delay={i * 30} />
            <Skeleton className="h-4 w-24 shrink-0 rounded" delay={i * 30 + 40} />
            {i === 1 ? (
              <Skeleton className="h-2.5 w-28 max-w-full shrink-0 rounded" delay={i * 30 + 60} />
            ) : null}
          </div>
        ))}
      </div>

      {[0, 1].map((block) => (
        <div
          key={block}
          className="overflow-hidden rounded-xl border border-zinc-200/90 bg-white p-4 shadow-2xs"
        >
          <div className="flex items-center gap-2 border-b border-zinc-100 pb-2.5">
            <Skeleton className="size-4 shrink-0 rounded" delay={block * 80} />
            <Skeleton className="h-3 w-32 shrink-0 rounded" delay={block * 80 + 20} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, row) => (
              <div key={row} className="min-w-0 space-y-1.5">
                <Skeleton className="h-2.5 w-16 shrink-0 rounded" delay={block * 80 + row * 25} />
                <Skeleton className="h-3.5 w-full max-w-[9rem] rounded" delay={block * 80 + row * 25 + 15} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Silueta del login (AuthLayout) mientras `useAuth` restaura tokens al abrir la app.
 */
export function AuthSessionSkeleton() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-canvas px-4 py-10 sm:py-14">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/2 h-[320px] w-[880px] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(228,0,43,0.04),transparent_72%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(#e2e4e8_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_35%,#000_55%,transparent_100%)] opacity-40" />
      </div>
      <div className="w-full" aria-hidden />
      <main className="relative z-10 w-full max-w-[420px] animate-plf-rise">
        <div
          className="overflow-hidden rounded-card border border-line bg-white p-7 shadow-card sm:p-9"
          role="status"
          aria-label="Restableciendo sesión"
        >
          <header className="text-center">
            <div className="mb-5 flex justify-center">
              <Skeleton className="h-[34px] w-[140px] rounded-md" />
            </div>
            <Skeleton className="mx-auto h-5 w-36 rounded-md" />
            <Skeleton className="mx-auto mt-2 h-3 w-48 max-w-full rounded" delay={40} />
          </header>
          <div className="mt-7 space-y-3.5">
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-28 rounded" delay={60} />
              <Skeleton className="h-10 w-full rounded-lg" delay={80} />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-24 rounded" delay={100} />
              <Skeleton className="h-10 w-full rounded-lg" delay={120} />
            </div>
            <Skeleton className="mt-1 h-11 w-full rounded-lg" delay={140} />
          </div>
        </div>
      </main>
      <footer className="relative z-10 mt-8 flex flex-col items-center gap-2.5">
        <Skeleton className="h-3 w-52 rounded" delay={160} />
        <Skeleton className="h-8 w-[280px] rounded-full" delay={180} />
      </footer>
    </div>
  );
}

/** Misma composición que `BandejaPage` cuando `data === null` (lista + lectura). */
function BandejaSessionSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="mb-3 flex h-14 shrink-0 items-center justify-between gap-x-4 border-b border-zinc-200/80 px-3 lg:-mx-4 lg:px-4">
        <div className="flex min-w-0 shrink-0 items-center gap-x-3">
          <Skeleton className="h-5 w-28 shrink-0 rounded-md" />
          <span aria-hidden className="hidden h-4 w-px shrink-0 bg-zinc-200/90 sm:inline-block" />
          <Skeleton className="h-3 w-44 max-w-[min(100%,280px)] rounded" delay={40} />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Skeleton className="h-8 w-8 rounded-lg" delay={60} />
          <Skeleton className="h-8 min-w-[7rem] rounded-lg" delay={80} />
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <ResizablePanelGroup className="h-full overflow-hidden rounded-xl border border-zinc-200/80 bg-white shadow-2xs">
          <ResizablePanel defaultSize="26%" minSize="20%" maxSize="45%" className="flex flex-col">
            <div className="flex shrink-0 flex-col gap-2.5 px-3.5 pb-2.5 pt-3">
              <Skeleton className="h-8 w-full rounded-lg" />
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <InboxListSkeleton rows={9} />
            </div>
          </ResizablePanel>
          <ResizableHandle withHandle className="bg-zinc-200/80" />
          <ResizablePanel minSize="35%" className="flex flex-col overflow-hidden">
            <MailReadingPaneSkeleton />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}

/** Listado de tickets: `ModuleHeader` + barra de criterios + `TicketCardsSkeleton` como en `TicketsPage`. */
function TicketsListSessionSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-1.5 py-2.5 sm:hidden">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <Skeleton className="h-10 min-w-0 flex-1 rounded-lg" delay={25} />
        <Skeleton className="size-10 shrink-0 rounded-lg" delay={45} />
        <Skeleton className="size-10 shrink-0 rounded-lg" delay={65} />
      </div>
      <div className="mb-3 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-zinc-200/80 px-3 lg:-mx-4 lg:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="h-[22px] w-28 shrink-0 rounded-md" />
          <div className="hidden items-center gap-1.5 sm:flex">
            <Skeleton className="h-7 w-[4.75rem] rounded-lg" delay={20} />
            <Skeleton className="h-7 w-[5rem] rounded-lg" delay={40} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-3 w-36 rounded" delay={30} />
          <Skeleton className="h-8 min-w-[7rem] shrink-0 rounded-lg" delay={50} />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <div className="mb-3.5 hidden min-h-8 sm:grid">
          <div className="col-start-1 row-start-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-8 w-[290px] rounded-lg" />
              <Skeleton className="h-8 w-[132px] rounded-lg" delay={25} />
              <Skeleton className="h-8 w-[112px] rounded-lg" delay={45} />
            </div>
            <Skeleton className="h-8 w-28 shrink-0 rounded-lg" delay={65} />
          </div>
        </div>
        <div className="sm:hidden">
          <TicketCardsSkeleton compact />
        </div>
        <div className="hidden sm:block">
          <TicketCardsSkeleton count={9} />
        </div>
      </div>
    </div>
  );
}

function GenericModuleSessionSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="mb-3 flex h-14 shrink-0 items-center justify-between gap-x-4 border-b border-zinc-200/80 px-3 lg:-mx-4 lg:px-4">
        <div className="flex min-w-0 shrink-0 items-center gap-x-3">
          <Skeleton className="h-5 w-40 shrink-0 rounded-md" />
          <span aria-hidden className="hidden h-4 w-px shrink-0 bg-zinc-200/90 sm:inline-block" />
          <Skeleton className="h-3 w-32 max-w-full rounded" delay={35} />
        </div>
        <Skeleton className="h-8 w-28 shrink-0 rounded-lg" delay={55} />
      </div>
      <div className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-line bg-white shadow-card">
        <div className="shrink-0 border-b border-line px-4 py-3">
          <Skeleton className="h-4 w-56 max-w-full rounded-md" />
        </div>
        <div className="min-h-0 flex-1 overflow-hidden p-2">
          <TableSkeleton rows={7} columns={5} />
        </div>
      </div>
    </div>
  );
}

function sessionMainSkeleton(pathname: string) {
  const normalized = pathname.toLowerCase();
  const segments = pathname.split("/").filter(Boolean);

  if (normalized === "/" || normalized.startsWith("/bandeja")) {
    return <BandejaSessionSkeleton />;
  }

  const ticketIdSegment = segments[0] === "tickets" ? segments[1] : undefined;
  const isTicketDetail =
    ticketIdSegment !== undefined && /^\d+$/.test(ticketIdSegment) && !normalized.includes("/imprimir");
  if (isTicketDetail) {
    return <TicketDetailSkeleton />;
  }

  if (normalized.startsWith("/tickets") && !normalized.includes("/imprimir")) {
    return <TicketsListSessionSkeleton />;
  }

  return <GenericModuleSessionSkeleton />;
}

const PHONE_NAV_TOGGLE_ROUTES =
  /^\/(clientes|staff|roles|permisos|sedes|departamentos|reportes|configuracion|tareas|reclamaciones|discrepancias|retiros|asignaciones|calidad\/hca|tickets\/(motivos|veredictos))(\/|$)/i;

/**
 * Silueta del armazón (Sidebar + main) mientras llega el usuario en rutas protegidas.
 * El área principal imita bandeja, listado de tickets o ficha según `pathname`.
 */
export function AppShellSessionSkeleton({ pathname = "/" }: { pathname?: string } = {}) {
  // La lista de tickets lleva la hamburguesa en su propia fila superior: no hay franja global.
  const ownsNavToggle = /^\/tickets(\/(historico|\d+))?\/?$/i.test(pathname);
  // Phone lists and detail headers claim the toggle below `sm`; on tablets the global strip stays.
  const phoneOwnsNavToggle = PHONE_NAV_TOGGLE_ROUTES.test(pathname);
  return (
    <div
      className="flex h-dvh bg-canvas print:block print:h-auto"
      role="status"
      aria-label="Restableciendo sesión"
    >
      <aside className="no-print print:hidden relative hidden h-dvh w-60 shrink-0 flex-col border-r border-zinc-200/80 bg-white select-none lg:flex">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200/80 px-3">
          <Skeleton className="h-6 w-[7.5rem] rounded-md" />
          <Skeleton className="size-8 rounded-full" delay={30} />
        </div>
        <div className="flex flex-1 flex-col gap-4 overflow-hidden p-2.5 pt-3">
          {[0, 1, 2, 3].map((section) => (
            <div key={section} className="space-y-2">
              <Skeleton className="h-2.5 w-20 rounded" delay={section * 45} />
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex h-[34px] items-center gap-2.5 rounded-lg px-2.5">
                  <Skeleton className="size-4 shrink-0 rounded" delay={section * 45 + row * 25} />
                  <Skeleton className="h-3 flex-1 rounded" delay={section * 45 + row * 25 + 15} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="shrink-0 border-t border-zinc-200/80 p-3">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3 w-28 rounded" />
              <Skeleton className="h-2.5 w-36 rounded" delay={20} />
            </div>
          </div>
        </div>
      </aside>
      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden print:block print:h-auto">
        {!ownsNavToggle && (
          <div
            className={`grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-zinc-200/80 bg-white px-1.5 lg:hidden ${phoneOwnsNavToggle ? "max-sm:hidden" : ""}`}
          >
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="size-7 rounded-full" delay={30} />
            <span aria-hidden />
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col px-3 pb-3 lg:px-4 lg:pb-3.5">
          {sessionMainSkeleton(pathname)}
        </div>
      </main>
    </div>
  );
}
