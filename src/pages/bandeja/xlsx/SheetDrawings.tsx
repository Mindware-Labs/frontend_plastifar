import type { DrawingModel } from "./drawingLayout";

interface SheetDrawingsProps {
  drawings: DrawingModel[];
  /** Dónde cae la celda A1: lo que ocupan los encabezados. */
  left: number;
  top: number;
}

/** Imágenes y formas flotando sobre la hoja, en el orden de apilado del archivo. */
export function SheetDrawings({ drawings, left, top }: SheetDrawingsProps) {
  return drawings.map((drawing, position) => {
    const box = { left: left + drawing.x, top: top + drawing.y, width: drawing.width, height: drawing.height };
    const className = "pointer-events-none absolute z-[5]";

    if (drawing.kind === "image") {
      return <img key={position} src={drawing.src} alt="" className={`${className} max-w-none`} style={box} />;
    }

    if (drawing.kind === "line") {
      const { width, height, flipH, flipV } = drawing;
      return (
        <svg key={position} className={`${className} overflow-visible`} style={box}>
          <line
            x1={flipH ? width : 0}
            y1={flipV ? height : 0}
            x2={flipH ? 0 : width}
            y2={flipV ? 0 : height}
            stroke={drawing.color}
            strokeWidth={drawing.strokeWidth}
          />
        </svg>
      );
    }

    return (
      <div
        key={position}
        className={`${className} flex flex-col overflow-hidden px-1 leading-tight whitespace-pre-wrap`}
        style={{ ...box, ...drawing.css }}
      >
        {drawing.text}
      </div>
    );
  });
}
