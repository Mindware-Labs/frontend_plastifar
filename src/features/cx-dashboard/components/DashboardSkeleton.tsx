import { Skeleton } from "../../../components/ui/Skeleton";

/**
 * El tablero mientras llega su única lectura.
 *
 * Usa la misma rejilla que el tablero cargado (`cx-board` y sus áreas), así que
 * al llegar los datos cada pieza se llena en su sitio. Ninguna cifra: un cero
 * afirmaría «no hay vencidos», no «todavía no se sabe».
 */

const PANELS = [
  { area: "trend", rows: 0 },
  { area: "stage", rows: 3 },
  { area: "states", rows: 4 },
  { area: "agents", rows: 4 },
  { area: "topics", rows: 5 },
  { area: "channels", rows: 4 },
] as const;

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Cargando el tablero de operaciones" className="cx-board">
      <div className="cx-kpis">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="cx-kpi">
            <div className="cx-kpi-tile rounded-card border border-line bg-white shadow-2xs">
              <div className="flex items-center justify-between">
                <Skeleton className="h-2.5 w-24 max-w-[60%]" delay={i * 60} />
                <Skeleton className="h-[22px] w-[22px] !rounded-md" delay={i * 60 + 20} />
              </div>
              <Skeleton className="my-1.5 h-6 w-14" delay={i * 60 + 40} />
              <Skeleton className="h-2.5 w-28 max-w-full" delay={i * 60 + 60} />
            </div>
          </div>
        ))}
      </div>

      {PANELS.map(({ area, rows }, p) => (
        <section key={area} className={`cx-panel cx-area-${area}`}>
          <div className="cx-panel-head">
            <Skeleton className="h-3.5 w-3.5" delay={p * 40} />
            <Skeleton className="h-2.5 w-32 max-w-[60%]" delay={p * 40 + 20} />
          </div>
          <div className="cx-panel-body">
            {rows === 0 ? (
              <>
                <Skeleton className="mb-3 h-4 w-3/5 shrink-0" delay={60} />
                <div className="cx-chart">
                  <Skeleton className="absolute inset-0" delay={90} />
                </div>
              </>
            ) : (
              <div className="cx-rows">
                {Array.from({ length: rows }).map((_, row) => (
                  <div key={row} className="cx-bar-row">
                    <Skeleton className="h-2.5 w-2/5" delay={row * 50} />
                    <Skeleton className="h-1.5 w-full !rounded-full" delay={row * 50 + 25} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
