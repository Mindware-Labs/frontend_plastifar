import type { CSSProperties, ReactNode } from "react";
import { Td } from "../../../components/ui/DataTable";
import type { RowPhase } from "./useRowMotion";

interface RowMotionCellProps {
  phase: RowPhase;
  className?: string;
  innerClassName?: string;
  /** Rótulo del campo: en teléfono, donde no hay cabecera de columna, va sobre el valor. */
  label?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Celda que se despliega o pliega con su renglón según la fase. */
export function RowMotionCell({ phase, className = "", innerClassName = "", label, style, children }: RowMotionCellProps) {
  const collapsed = phase === "from" || phase === "hold" || phase === "out";
  const ready = phase === "hold" || phase === "in" || phase === "arm" || phase === "out";
  const motion = phase === "out" || phase === "arm" ? "out" : phase === "idle" ? "idle" : "in";
  return (
    <Td
      style={style}
      data-label={label}
      className={`!py-0 ${
        label
          ? "max-sm:before:block max-sm:before:pb-0.5 max-sm:before:font-heading max-sm:before:text-[10px] max-sm:before:font-bold max-sm:before:uppercase max-sm:before:tracking-[0.08em] max-sm:before:text-faint max-sm:before:content-[attr(data-label)]"
          : ""
      } ${className}`}
    >
      <div
        className="plf-apple-row-shell"
        data-collapsed={collapsed ? "true" : "false"}
        data-ready={ready ? "true" : "false"}
        data-motion={motion}
      >
        <div className="plf-apple-row-clip">
          <div
            className={`${innerClassName} ${
              phase === "in"
                ? "animate-plf-apple-row-in"
                : phase === "out"
                  ? "animate-plf-apple-row-out"
                  : phase === "from" || phase === "hold"
                    ? "opacity-0"
                    : ""
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </Td>
  );
}
