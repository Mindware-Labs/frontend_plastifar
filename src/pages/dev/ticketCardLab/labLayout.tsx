import { CheckCircle2, TriangleAlert } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { TicketListItemResponse } from "../../../types/api";
import { MeasuredBox } from "./labControls";
import { referenceHeight, type CardSize } from "./labState";
import type { CardVariant } from "./labVariants";

export interface LabGrid {
  className: string;
  style?: CSSProperties;
}

/** Lo que toda tarjeta del laboratorio necesita del estado de la página. */
export interface LabCardContext {
  sizes: Record<string, CardSize>;
  onMeasure: (id: string, size: CardSize) => void;
  showSizes: boolean;
  isChecked: (id: number) => boolean;
  onToggleSelect: (id: number) => void;
  onOpen: (ticket: TicketListItemResponse) => void;
}

export interface GalleryItem {
  key: string;
  ticket: TicketListItemResponse;
  department: string | null;
  caption?: ReactNode;
}

export function SectionHeading({
  step,
  title,
  description,
  children,
}: {
  step: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <span className="font-heading text-[10px] font-bold uppercase tracking-[0.09em] text-brand-red">{step}</span>
        <h2 className="font-heading text-[15px] font-bold text-ink">{title}</h2>
        <p className="max-w-3xl text-[12px] text-subtle">{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function SizeTag({ size, reference }: { size: CardSize | undefined; reference: number | null }) {
  if (!size) return <span className="h-5" />;
  const delta = reference === null ? 0 : size.height - reference;
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center gap-1.5 rounded-md px-1.5 font-mono text-[10.5px] tabular-nums ${
        delta === 0 ? "bg-white/70 text-faint ring-1 ring-line" : "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70"
      }`}
      title={delta === 0 ? "Ancho × alto natural de la tarjeta" : `Se sale ${delta} px del alto de referencia (${reference} px)`}
    >
      {size.width} × {size.height} px
      {delta !== 0 && <span className="font-semibold">{delta > 0 ? `+${delta}` : delta}</span>}
    </span>
  );
}

function HeightSummary({ heights, reference, total }: { heights: number[]; reference: number | null; total: number }) {
  if (reference === null || heights.length < total) return <div className="mb-3 h-7" />;
  const off = heights.filter((height) => height !== reference).length;
  const aligned = off === 0;
  return (
    <div
      className={`mb-3 inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium ${
        aligned ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
      }`}
    >
      {aligned ? <CheckCircle2 aria-hidden className="size-3.5" /> : <TriangleAlert aria-hidden className="size-3.5" />}
      {aligned
        ? `Las ${total} tarjetas miden ${reference} px de alto: la cuadrícula alinea.`
        : `${off} de ${total} tarjetas se salen del alto de referencia (${reference} px).`}
    </div>
  );
}

/** Tarjetas a su alto natural, sin estirarlas, con las notas del laboratorio debajo para que nada flote encima. */
export function CardGallery({
  items,
  variant,
  grid,
  ctx,
  measurePrefix,
}: {
  items: GalleryItem[];
  variant: CardVariant;
  grid: LabGrid;
  ctx: LabCardContext;
  measurePrefix: string;
}) {
  const ids = items.map((item) => `${measurePrefix}:${variant.id}:${item.key}`);
  const heights = ids.map((id) => ctx.sizes[id]?.height).filter((height): height is number => height !== undefined);
  const reference = referenceHeight(heights);
  const Card = variant.Card;

  return (
    <>
      {ctx.showSizes && <HeightSummary heights={heights} reference={reference} total={items.length} />}
      <div className={grid.className} style={grid.style}>
        {items.map((item, i) => (
          <div key={item.key} className="flex min-w-0 flex-col gap-2">
            <MeasuredBox id={ids[i]} onMeasure={ctx.onMeasure}>
              <Card
                ticket={item.ticket}
                checked={ctx.isChecked(item.ticket.id)}
                department={item.department}
                onToggleSelect={ctx.onToggleSelect}
                onOpen={() => ctx.onOpen(item.ticket)}
              />
            </MeasuredBox>
            {(item.caption || ctx.showSizes) && (
              <div className="flex h-6 min-w-0 items-center justify-between gap-2">
                <div className="min-w-0 flex-1">{item.caption}</div>
                {ctx.showSizes && <SizeTag size={ctx.sizes[ids[i]]} reference={reference} />}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
