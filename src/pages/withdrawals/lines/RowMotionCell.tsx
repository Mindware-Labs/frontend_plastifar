import type { CSSProperties, ReactNode } from "react";
import { Td } from "../../../components/ui/DataTable";
import type { RowPhase } from "./useRowMotion";

interface RowMotionCellProps {
  phase: RowPhase;
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Celda que se despliega o pliega con su renglón según la fase. */
export function RowMotionCell({ phase, className = "", innerClassName = "", style, children }: RowMotionCellProps) {
  const collapsed = phase === "from" || phase === "hold" || phase === "out";
  const ready = phase === "hold" || phase === "in" || phase === "arm" || phase === "out";
  const motion = phase === "out" || phase === "arm" ? "out" : phase === "idle" ? "idle" : "in";
  return (
    <Td style={style} className={`!py-0 ${className}`}>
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
