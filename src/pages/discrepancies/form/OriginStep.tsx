import { Building2, CheckCircle2, Info, Truck } from "lucide-react";
import { Controller, type Control, type UseFormRegister } from "react-hook-form";
import { DateField, LookupField, type FieldState } from "../../../components/ui/Field";
import { resolveTicketLabel, searchTickets } from "../../../lib/discrepancies";
import type { DiscrepancyFormValues } from "./discrepancySchema";

interface OriginStepProps {
  control: Control<DiscrepancyFormValues>;
  register: UseFormRegister<DiscrepancyFormValues>;
  ticketIdValue: string;
  ticketLabel: string | undefined;
  ticketInfo: { code: string | null; subject: string | null };
  /** «Ticket» o «Tarea». */
  contextCodeLabel: string;
  clientName: string | undefined;
  ticketFieldState: FieldState;
  ticketError: string | undefined;
  /** El ticket viene fijado (edición o alta desde un ticket) y no se puede cambiar. */
  ticketLocked: boolean;
  onSelectTicket: (label: string, clientHint: string | undefined) => void;
  onClearTicket: () => void;
  discrepancyDate: string;
  onDateChange: (date: string) => void;
  /** Productos del ticket que se proponen como líneas en el paso 2. */
  recommendedCount: number;
}

const LABEL_CLASS = "font-heading text-[11.5px] font-semibold text-faint";
const CELL_CLASS = "p-5 flex flex-col justify-center gap-1.5";

/** Paso 1: caso vinculado, cliente, asunto y fecha de investigación. */
export function OriginStep(props: OriginStepProps) {
  const { ticketIdValue, ticketLabel, ticketInfo, contextCodeLabel, clientName } = props;

  return (
    <div className="flex flex-col gap-4 animate-plf-fade">
      <div className="rounded-xl border border-zinc-200/90 bg-white shadow-2xs overflow-hidden">
        <div className="border-b border-zinc-100 bg-zinc-50/70 px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 items-center justify-center rounded-lg bg-zinc-200/60 text-zinc-700">
              <Truck className="size-4 text-zinc-700" />
            </div>
            <div>
              <h3 className="font-heading text-xs font-semibold text-zinc-900">Origen del caso y fecha de investigación</h3>
              <p className="text-[11px] text-zinc-500">Información vinculada al caso y fecha oficial para la investigación.</p>
            </div>
          </div>
          {ticketLabel && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              <CheckCircle2 className="size-3 text-emerald-600" />
              <span>{contextCodeLabel} vinculada</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-100 border-b border-zinc-100">
          <div className={CELL_CLASS}>
            <label className={LABEL_CLASS}>{contextCodeLabel} vinculada</label>
            {ticketIdValue ? (
              <div className="flex items-center justify-between gap-2 h-9">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 font-mono text-xs font-bold text-zinc-900 bg-zinc-100 border border-zinc-200/80 px-2.5 py-1 rounded-md">
                    {ticketInfo.code || ticketIdValue}
                  </span>
                  <span className="text-[11.5px] text-faint truncate">Caso registrado</span>
                </div>
                {!props.ticketLocked && (
                  <button
                    type="button"
                    onClick={props.onClearTicket}
                    className="shrink-0 text-xs text-brand-red hover:underline font-medium cursor-pointer"
                  >
                    Cambiar
                  </button>
                )}
                <input type="hidden" {...props.register("ticketId")} value={ticketIdValue} />
              </div>
            ) : (
              <Controller
                name="ticketId"
                control={props.control}
                render={({ field }) => (
                  <LookupField
                    size="sm"
                    label=""
                    required
                    name={field.name}
                    value={field.value}
                    selectedLabel={ticketLabel}
                    onChange={(value, option) => {
                      field.onChange(value);
                      if (option) props.onSelectTicket(option.label, option.hint);
                    }}
                    onBlur={field.onBlur}
                    placeholder="Elige un ticket…"
                    searchPlaceholder="Número, asunto o cliente…"
                    search={searchTickets}
                    resolveSelectedLabel={resolveTicketLabel}
                    disabled={props.ticketLocked}
                    state={props.ticketFieldState}
                    error={props.ticketError}
                  />
                )}
              />
            )}
          </div>

          <div className={CELL_CLASS}>
            <label className={LABEL_CLASS}>Cliente asociado</label>
            <div className="flex items-center gap-2 h-9 min-w-0">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-zinc-100 border border-zinc-200/60 text-zinc-500">
                <Building2 className="size-3.5" />
              </div>
              <span className="text-xs font-semibold text-zinc-800 truncate" title={clientName || "No especificado"}>
                {clientName || "No especificado"}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-100">
          <div className={CELL_CLASS}>
            <label className={LABEL_CLASS}>Asunto del caso</label>
            <div className="flex items-center h-9 min-w-0">
              <p
                className="text-xs font-semibold text-zinc-800 truncate leading-normal"
                title={ticketInfo.subject || ticketLabel || "Sin asunto"}
              >
                {ticketInfo.subject || ticketLabel || "Sin asunto registrado"}
              </p>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-center">
            <DateField
              id="discrepancy-date"
              label="Fecha de investigación"
              required
              value={props.discrepancyDate}
              onChange={props.onDateChange}
              placeholder="Seleccionar fecha…"
              headerLabel="Fecha de investigación"
              align="end"
            />
          </div>
        </div>

        <div className="bg-zinc-50/50 px-5 sm:px-6 py-2.5 border-t border-zinc-100 text-[11px] text-faint flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Info className="size-3.5 shrink-0 text-zinc-400" />
            <span>Documenta diferencias entre la carga facturada y la despachada físicamente.</span>
          </div>
          {props.recommendedCount > 0 ? (
            <div className="flex items-center gap-1.5 text-zinc-500 font-medium">
              <span>
                {props.recommendedCount} producto{props.recommendedCount === 1 ? "" : "s"} para revisar en el Paso 2
              </span>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5 text-faint">
              <span>Trazabilidad de precinto y contenedor</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
