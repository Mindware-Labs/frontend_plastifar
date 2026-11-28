import type { ReactNode } from "react";

/* Caja del resumen de reportes. Vino del tablero viejo (pages/dashboard), del que
 * solo sobrevivio esta pieza: el Dashboard actual vive en features/cx-dashboard. */

/**
 * Caja del tablero: filete, canto de 2 px y nada mas.
 *
 * Es el unico contenedor de esta pantalla. No hay tarjeta, no hay sombra y no
 * hay fondo tintado para "senalar seccion": la separacion la hace el filete,
 * igual que en el resto del panel.
 */
export function Board({
  title,
  hint,
  actions,
  children,
  className = "",
  bodyClassName = "",
}: {
  title: string;
  /** Una linea que dice de donde sale lo que se esta mirando. */
  hint?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={`flex min-w-0 flex-col rounded-edge border border-line bg-white ${className}`}
    >
      {/* Envuelve a proposito. Con `flex-nowrap` el titulo y su linea de apoyo
          se comian en puntos suspensivos a ancho de telefono para dejarle sitio
          a una leyenda que puede bajar de renglon sin costo. */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-line px-4 py-2.5">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="truncate font-heading text-[10px] font-semibold uppercase leading-none tracking-[0.08em] text-faint">
            {title}
          </h2>
          {/* Phones wrap the hint: truncated, «Los 10 con más tickets · …» lost what the box counts. */}
          {hint && <p className="text-[11.5px] leading-tight text-subtle sm:truncate">{hint}</p>}
        </span>
        {/* `basis-full` en angosto: sin el, el titulo se encogia hasta los puntos
            suspensivos para dejarle la linea a la leyenda. Bajando de renglon,
            los dos caben enteros. */}
        {actions && (
          <span className="flex basis-full items-center gap-2 sm:basis-auto sm:shrink-0">
            {actions}
          </span>
        )}
      </header>
      {/* `overflow-hidden`: el cuerpo reparte el alto que le queda; sin el, una
          grafica que pide mas alto del disponible se dibuja sobre la cabecera. */}
      <div className={`flex min-h-0 flex-1 flex-col overflow-hidden p-4 ${bodyClassName}`}>
        {children}
      </div>
    </section>
  );
}
