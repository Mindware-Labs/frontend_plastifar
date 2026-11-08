import { FlaskConical, RotateCcw, SquarePen } from "lucide-react";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Button } from "../../components/ui/Button";
import { SegmentedFilter } from "../../components/ui/SegmentedFilter";
import { TicketCardsSkeleton } from "../../components/ui/Skeleton";
import { useReceipts } from "../../context/useReceipts";
import { TicketCard } from "../tickets/list/TicketCard";
import {
  LabField,
  LabInput,
  LabNumber,
  LabSelect,
  LabSwitch,
  MeasuredBox,
} from "./ticketCardLab/labControls";
import {
  ACTIVITY_OPTIONS,
  BASE_DRAFT,
  LAB_CASES,
  PRIORITY_OPTIONS,
  SLA_OPTIONS,
  STATUS_OPTIONS,
  draftDepartment,
  draftToTicket,
  type CardDraft,
} from "./ticketCardLab/labFixtures";
import { CardGallery, SectionHeading, SizeTag, type LabCardContext, type LabGrid } from "./ticketCardLab/labLayout";
import { useStoredState, type CardSize } from "./ticketCardLab/labState";
import { CARD_VARIANTS, type CardVariant } from "./ticketCardLab/labVariants";
import { RealTicketsGallery } from "./ticketCardLab/RealTicketsGallery";

type WidthMode = "listado" | "fijo";
type Surface = "lienzo" | "blanco";
type Source = "casos" | "reales";

interface LabView {
  width: WidthMode;
  fixedWidth: number;
  surface: Surface;
  guides: boolean;
  sizes: boolean;
  forceSelected: boolean;
  galleryVariant: string;
}

const DEFAULT_VIEW: LabView = {
  width: "listado",
  fixedWidth: 372,
  surface: "lienzo",
  guides: false,
  sizes: true,
  forceSelected: false,
  galleryVariant: "actual",
};

/** Las mismas clases que TicketCardGrid: con este modo cada columna mide lo que mide en /tickets. */
const LISTING_GRID = "grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3";

const GUIDES =
  "[&_article_*]:outline-1 [&_article_*]:outline-dashed [&_article_*]:-outline-offset-1 [&_article_*]:outline-sky-500/45";

/** El esqueleto trae su propia cuadrícula de tres columnas; aquí se reduce a una para que ocupe la celda. */
const SKELETON_SINGLE_COLUMN = "[&>div>div]:grid-cols-1";

const EDITOR_TICKET_ID = -1;

const PRIORITY_SELECT = PRIORITY_OPTIONS.map((value) => ({ value, label: value }));
const STATUS_SELECT = STATUS_OPTIONS.map((value) => ({ value, label: value }));

/** Va debajo de la tarjeta: encima no flota nada que compita con su borde superior. */
function VariantCaption({ variant, size }: { variant: CardVariant; size: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <div className="flex h-6 min-w-0 items-center justify-between gap-2">
        <p className="truncate font-heading text-[12.5px] font-bold text-ink" title={variant.source}>
          {variant.name}
        </p>
        {size}
      </div>
      <p className="line-clamp-2 h-8 text-[11.5px] leading-4 text-subtle" title={variant.summary}>
        {variant.summary}
      </p>
    </div>
  );
}

function CaseCaption({ label, note, active, onEdit }: { label: string; note: string; active: boolean; onEdit: () => void }) {
  return (
    <div className="flex h-6 min-w-0 items-center gap-2">
      <p className="min-w-0 flex-1 truncate text-[11.5px]" title={note}>
        <span className="font-heading font-bold text-ink">{label}</span>
        <span className="text-faint"> · {note}</span>
      </p>
      <button
        type="button"
        onClick={onEdit}
        className={`inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-md border px-1.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 ${
          active ? "border-brand-red/30 bg-brand-red/5 text-brand-red" : "border-zinc-200 bg-white text-zinc-600 hover:text-ink"
        }`}
      >
        <SquarePen aria-hidden className="size-3" />
        {active ? "En el editor" : "Editar"}
      </button>
    </div>
  );
}

export function TicketCardLabPage() {
  const receipts = useReceipts();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useStoredState<CardDraft>("plf.ticketCardLab.draft", BASE_DRAFT);
  const [caseId, setCaseId] = useStoredState("plf.ticketCardLab.case", "tipico");
  const [view, setView] = useStoredState<LabView>("plf.ticketCardLab.view", DEFAULT_VIEW);
  const [source, setSource] = useState<Source>("casos");
  const [selected, setSelected] = useState<ReadonlySet<number>>(() => new Set());
  const [sizes, setSizes] = useState<Record<string, CardSize>>({});

  const patchView = (patch: Partial<LabView>) => setView((current) => ({ ...current, ...patch }));

  const edit = <K extends keyof CardDraft>(key: K, value: CardDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setCaseId("");
  };

  const loadCase = (id: string) => {
    const found = LAB_CASES.find((labCase) => labCase.id === id);
    if (!found) return;
    setDraft(found.draft);
    setCaseId(found.id);
  };

  const onMeasure = useCallback((id: string, size: CardSize) => {
    setSizes((prev) => {
      const current = prev[id];
      return current && current.width === size.width && current.height === size.height ? prev : { ...prev, [id]: size };
    });
  }, []);

  const ctx: LabCardContext = {
    sizes,
    onMeasure,
    showSizes: view.sizes,
    isChecked: (id) => view.forceSelected || selected.has(id),
    onToggleSelect: (id) =>
      setSelected((prev) => {
        const next = new Set(prev);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    onOpen: (ticket) =>
      receipts.done({
        action: "lab-abrir-ticket",
        title: `Se abriría ${ticket.number}`,
        detail: "En el listado, el clic lleva a la ficha del ticket.",
      }),
  };

  const grid: LabGrid =
    view.width === "listado"
      ? { className: LISTING_GRID }
      : { className: "grid gap-3.5", style: { gridTemplateColumns: `repeat(auto-fill, ${view.fixedWidth}px)` } };

  const galleryVariant = CARD_VARIANTS.find((variant) => variant.id === view.galleryVariant) ?? CARD_VARIANTS[0];
  const editorTicket = draftToTicket(draft, EDITOR_TICKET_ID);
  const editorDepartment = draftDepartment(draft);
  const caseOptions = [
    ...(caseId ? [] : [{ value: "", label: "Personalizado" }]),
    ...LAB_CASES.map((labCase) => ({ value: labCase.id, label: labCase.label })),
  ];

  const caseItems = LAB_CASES.map((labCase, i) => ({
    key: labCase.id,
    ticket: draftToTicket(labCase.draft, -(100 + i)),
    department: draftDepartment(labCase.draft),
    caption: (
      <CaseCaption
        label={labCase.label}
        note={labCase.note}
        active={caseId === labCase.id}
        onEdit={() => {
          loadCase(labCase.id);
          scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    ),
  }));

  const actualHeight = sizes["cmp:actual"]?.height;
  const skeletonHeight = sizes["esqueleto"]?.height;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="-mx-3 mb-3 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-zinc-200/80 px-3 py-2 lg:-mx-4 lg:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-red/10 text-brand-red">
            <FlaskConical className="size-4.5" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <span className="font-heading text-[10px] font-bold uppercase tracking-[0.1em] text-brand-red">
              Vista temporal de diseño
            </span>
            <h1 className="truncate font-heading text-[18px] font-bold tracking-[-0.01em] text-ink">
              Laboratorio de la tarjeta de ticket
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
          <SegmentedFilter
            aria-label="Ancho de la tarjeta"
            items={[
              { key: "listado", label: "Como el listado" },
              { key: "fijo", label: "Ancho fijo" },
            ]}
            value={view.width}
            onChange={(width) => patchView({ width })}
          />
          {view.width === "fijo" && (
            <input
              type="range"
              min={260}
              max={640}
              step={4}
              value={view.fixedWidth}
              aria-label="Ancho fijo de la tarjeta en píxeles"
              onChange={(e) => patchView({ fixedWidth: Number(e.target.value) })}
              className="w-28 cursor-pointer accent-brand-red"
            />
          )}
          <span className="w-12 font-mono text-[11px] tabular-nums text-faint" title="Ancho actual de la tarjeta">
            {sizes["cmp:actual"] ? `${sizes["cmp:actual"].width}px` : ""}
          </span>
          <SegmentedFilter
            aria-label="Fondo"
            items={[
              { key: "lienzo", label: "Lienzo" },
              { key: "blanco", label: "Blanco" },
            ]}
            value={view.surface}
            onChange={(surface) => patchView({ surface })}
          />
          <LabSwitch label="Guías" checked={view.guides} onChange={(guides) => patchView({ guides })} />
          <LabSwitch label="Medidas" checked={view.sizes} onChange={(on) => patchView({ sizes: on })} />
          <LabSwitch
            label="Seleccionadas"
            checked={view.forceSelected}
            onChange={(forceSelected) => patchView({ forceSelected })}
          />
        </div>
      </header>

      <div
        ref={scrollRef}
        className={`min-h-0 flex-1 overflow-y-auto pb-10 transition-colors duration-200 ${
          view.surface === "blanco" ? "bg-white" : ""
        } ${view.guides ? GUIDES : ""}`}
      >
        <section>
          <SectionHeading
            step="1 · Editor"
            title="Ticket en edición"
            description="Cambia cualquier dato y mira abajo cómo responde cada diseño. Los vencimientos se calculan contra la hora actual."
          >
            <Button size="sm" variant="secondary" onClick={() => loadCase("tipico")}>
              <RotateCcw className="size-3.5" />
              Restablecer
            </Button>
          </SectionHeading>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-card border border-line bg-white p-4 shadow-card md:grid-cols-4 xl:grid-cols-6">
            <LabField label="Partir de un caso" className="col-span-2">
              <LabSelect value={caseId} options={caseOptions} onChange={loadCase} />
            </LabField>
            <LabField label="Código">
              <LabInput value={draft.number} onChange={(v) => edit("number", v)} />
            </LabField>
            <LabField label="Asunto" hint={`${draft.subject.length} caracteres`} className="col-span-2 md:col-span-4 xl:col-span-3">
              <LabInput value={draft.subject} onChange={(v) => edit("subject", v)} />
            </LabField>

            <LabField label="Cliente" hint="Vacío: sin cliente" className="col-span-2">
              <LabInput value={draft.clientName} onChange={(v) => edit("clientName", v)} />
            </LabField>
            <LabField label="Código de cliente">
              <LabInput value={draft.clientCode} onChange={(v) => edit("clientCode", v)} />
            </LabField>
            <LabField label="Departamento" hint="Ruta con «/»" className="col-span-2">
              <LabInput value={draft.department} onChange={(v) => edit("department", v)} />
            </LabField>
            <LabField label="Motivo">
              <LabInput value={draft.topic} onChange={(v) => edit("topic", v)} />
            </LabField>

            <LabField label="Producto" hint="Vacío: sin productos" className="col-span-2">
              <LabInput value={draft.productName} onChange={(v) => edit("productName", v)} />
            </LabField>
            <LabField label="Código de producto">
              <LabInput value={draft.productCode} onChange={(v) => edit("productCode", v)} />
            </LabField>
            <LabField label="Productos extra">
              <LabNumber value={draft.extraProducts} min={0} max={12} onChange={(v) => edit("extraProducts", v)} />
            </LabField>
            <LabField label="Asignado a" hint="Vacío: sin asignar" className="col-span-2">
              <LabInput value={draft.assignee} onChange={(v) => edit("assignee", v)} />
            </LabField>

            <LabField label="Prioridad">
              <LabSelect value={draft.priority} options={PRIORITY_SELECT} onChange={(v) => edit("priority", v)} />
            </LabField>
            <LabField label="Estado">
              <LabSelect value={draft.status} options={STATUS_SELECT} onChange={(v) => edit("status", v)} />
            </LabField>
            <LabField label="Vencimiento (SLA)">
              <LabSelect value={draft.sla} options={SLA_OPTIONS} onChange={(v) => edit("sla", v)} />
            </LabField>
            <LabField label="Última actividad">
              <LabSelect value={draft.activity} options={ACTIVITY_OPTIONS} onChange={(v) => edit("activity", v)} />
            </LabField>
            <div className="flex items-end">
              <LabSwitch label="Solo lectura" checked={draft.readOnly} onChange={(v) => edit("readOnly", v)} />
            </div>
          </div>
        </section>

        <section className="mt-8">
          <SectionHeading
            step="2 · Comparar"
            title="El mismo ticket en cada diseño"
            description={
              view.width === "listado"
                ? "Cada columna mide lo que mide una tarjeta de /tickets con esta ventana; cambia el ancho de la ventana para ver los cortes de 1, 2 y 3 columnas."
                : `Todas las tarjetas a ${view.fixedWidth} px de ancho.`
            }
          />
          <div className={grid.className} style={grid.style}>
            {CARD_VARIANTS.map((variant) => (
              <div key={variant.id} className="flex min-w-0 flex-col gap-2">
                <MeasuredBox id={`cmp:${variant.id}`} onMeasure={onMeasure}>
                  <variant.Card
                    ticket={editorTicket}
                    checked={ctx.isChecked(EDITOR_TICKET_ID)}
                    department={editorDepartment}
                    onToggleSelect={ctx.onToggleSelect}
                    onOpen={() => ctx.onOpen(editorTicket)}
                  />
                </MeasuredBox>
                <VariantCaption
                  variant={variant}
                  size={view.sizes && <SizeTag size={sizes[`cmp:${variant.id}`]} reference={null} />}
                />
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11.5px] text-faint">
            Para probar otro diseño, crea un componente en <code className="font-mono">src/pages/dev/ticketCardLab/variants/</code>{" "}
            con las mismas props que <code className="font-mono">TicketCard</code> y regístralo en{" "}
            <code className="font-mono">labVariants.ts</code>.
          </p>
        </section>

        <section className="mt-8">
          <SectionHeading
            step="3 · Galería"
            title={source === "casos" ? "Casos límite" : "Tickets reales"}
            description="Aquí cada tarjeta va a su alto natural. En el listado se estiran a la altura de la fila y un desajuste queda disimulado; aquí se marca."
          >
            <SegmentedFilter
              aria-label="Diseño de la galería"
              items={CARD_VARIANTS.map((variant) => ({ key: variant.id, label: variant.short }))}
              value={galleryVariant.id}
              onChange={(id) => patchView({ galleryVariant: id })}
            />
            <SegmentedFilter
              aria-label="Origen de los datos"
              items={[
                { key: "casos", label: "Casos de prueba" },
                { key: "reales", label: "Tickets reales" },
              ]}
              value={source}
              onChange={setSource}
            />
          </SectionHeading>

          {source === "casos" ? (
            <CardGallery measurePrefix="caso" items={caseItems} variant={galleryVariant} grid={grid} ctx={ctx} />
          ) : (
            <RealTicketsGallery variant={galleryVariant} grid={grid} ctx={ctx} />
          )}
        </section>

        <section className="mt-8">
          <SectionHeading
            step="4 · Carga"
            title="Esqueleto de carga"
            description="Copia la tarjeta actual franja por franja. Si no mide lo mismo, la página salta cuando llegan los datos."
          >
            {view.sizes && skeletonHeight !== undefined && actualHeight !== undefined && (
              <span
                className={`inline-flex h-7 items-center rounded-lg px-2.5 font-mono text-[11px] tabular-nums ${
                  skeletonHeight === actualHeight ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
                }`}
              >
                Esqueleto {skeletonHeight} px · Actual {actualHeight} px
              </span>
            )}
          </SectionHeading>
          <div className={grid.className} style={grid.style}>
            <div className="flex min-w-0 flex-col gap-2">
              <div className={SKELETON_SINGLE_COLUMN}>
                <MeasuredBox id="esqueleto" onMeasure={onMeasure}>
                  <TicketCardsSkeleton count={1} />
                </MeasuredBox>
              </div>
              <p className="flex h-6 items-center font-heading text-[12px] font-bold text-ink">Esqueleto</p>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <TicketCard
                ticket={editorTicket}
                checked={ctx.isChecked(EDITOR_TICKET_ID)}
                department={editorDepartment}
                onToggleSelect={ctx.onToggleSelect}
                onOpen={() => ctx.onOpen(editorTicket)}
              />
              <p className="flex h-6 items-center font-heading text-[12px] font-bold text-ink">Tarjeta actual</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
