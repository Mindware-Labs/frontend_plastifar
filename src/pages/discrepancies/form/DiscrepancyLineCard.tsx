import { Trash2 } from "lucide-react";
import { useId } from "react";
import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { LookupField, SelectField, TextField } from "../../../components/ui/Field";
import type { LookupOption } from "../../../components/ui/LookupSelect";
import { resolveClientLabel, resolveProductLabel, searchClients, searchProductsWithPfi } from "../../../lib/lookups";
import type { DiscrepancyLine } from "../../../types/discrepancies";
import {
  DISCREPANCY_TYPE_OPTIONS,
  QUALIFIES_OPTIONS,
  type DiscrepancyFormValues,
  type DiscrepancyLineValues,
} from "./discrepancySchema";
import { LineStaffField } from "./LineStaffField";

interface DiscrepancyLineCardProps {
  index: number;
  control: Control<DiscrepancyFormValues>;
  register: UseFormRegister<DiscrepancyFormValues>;
  setValue: UseFormSetValue<DiscrepancyFormValues>;
  lineErrors: FieldErrors<DiscrepancyLineValues> | undefined;
  /** Línea guardada en la misma posición (edición), para rotular su cliente. */
  existingLine: DiscrepancyLine | undefined;
  ticketClientName: string | undefined;
  ticketClientId: number | undefined;
  /** Rótulo del cliente heredado del ticket, o «Buscar cliente…» si no hay. */
  ticketInheritedLabel: string;
  recommendedProductOptions: LookupOption[];
  ticketProductLabels: Map<string, string>;
  formHostKind: "ticket" | "task";
  canRemove: boolean;
  onRemove: () => void;
}

/** Ficha de una línea en dos filas: documentos y producto; problemática, nota de crédito y personal. */
export function DiscrepancyLineCard(props: DiscrepancyLineCardProps) {
  const { index, control, register, setValue, lineErrors } = props;
  const productPickerId = useId();
  const discrepancyType = useWatch({ control, name: `lines.${index}.discrepancyType` }) ?? "faltante";
  const quantityValue = useWatch({ control, name: `lines.${index}.quantity` }) ?? "";
  const qtyNum = Number(quantityValue) || 0;

  return (
    <div className="rounded-xl border border-line bg-white shadow-2xs overflow-hidden transition-all hover:border-zinc-300">
      <div className="border-b border-line-soft bg-zinc-50/70 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-5.5 items-center justify-center rounded-md bg-zinc-200/80 text-zinc-700 font-heading text-xs font-bold">
            {index + 1}
          </span>
          <span className="font-heading text-xs font-bold text-ink">Línea #{index + 1}</span>
          {qtyNum > 0 ? (
            discrepancyType === "sobrante" ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Sobrante: {qtyNum} und
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                Faltante: {qtyNum} und
              </span>
            )
          ) : (
            <span className="text-[11px] text-faint">(Indica la cantidad de {discrepancyType})</span>
          )}
        </div>

        {props.canRemove && (
          <button
            type="button"
            onClick={props.onRemove}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-faint hover:text-brand-red px-2 py-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
            title={`Quitar línea ${index + 1}`}
          >
            <Trash2 className="size-3.5" />
            <span>Quitar línea</span>
          </button>
        )}
      </div>

      <div className="p-3.5 sm:p-4 flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-start">
          <div className="lg:col-span-2">
            <TextField
              size="sm"
              label="# Reclamo"
              placeholder={props.formHostKind === "task" ? "El de la tarea" : "El del ticket"}
              error={lineErrors?.claimRef?.message}
              {...register(`lines.${index}.claimRef`)}
            />
          </div>

          <div className="lg:col-span-2">
            <TextField
              size="sm"
              label="Factura"
              required
              placeholder="B1500000123"
              error={lineErrors?.invoiceRef?.message}
              {...register(`lines.${index}.invoiceRef`)}
            />
          </div>

          <div className="lg:col-span-3">
            <Controller
              name={`lines.${index}.clientId`}
              control={control}
              render={({ field: clientField }) => {
                const isTicketClient =
                  clientField.value === "" ||
                  (props.ticketClientId !== undefined && clientField.value === String(props.ticketClientId));
                const existing = props.existingLine;
                const selectedLabel = isTicketClient
                  ? props.ticketClientName || undefined
                  : existing?.clientName && clientField.value === String(existing.clientId)
                    ? existing.clientName
                    : undefined;

                return (
                  <LookupField
                    size="sm"
                    label="Cliente"
                    name={clientField.name}
                    value={clientField.value}
                    selectedLabel={selectedLabel}
                    onChange={(value) => clientField.onChange(value)}
                    onBlur={clientField.onBlur}
                    placeholder={props.ticketInheritedLabel}
                    searchPlaceholder="Buscar cliente…"
                    clearLabel={props.ticketInheritedLabel}
                    search={searchClients}
                    resolveSelectedLabel={resolveClientLabel}
                    error={lineErrors?.clientId?.message}
                  />
                );
              }}
            />
          </div>

          <div className="lg:col-span-5">
            <Controller
              name={`lines.${index}.productId`}
              control={control}
              render={({ field: productField }) => (
                <LookupField
                  size="sm"
                  label="Producto"
                  required
                  id={productPickerId}
                  value={productField.value}
                  selectedLabel={props.ticketProductLabels.get(productField.value)}
                  onChange={(value) => productField.onChange(value)}
                  onBlur={productField.onBlur}
                  placeholder="Buscar producto…"
                  searchPlaceholder="Código o descripción…"
                  search={searchProductsWithPfi}
                  recommendedOptions={props.recommendedProductOptions}
                  resolveSelectedLabel={resolveProductLabel}
                  error={lineErrors?.productId?.message}
                />
              )}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-12 gap-3 items-start pt-2 border-t border-line-soft">
          <div className="lg:col-span-2">
            <Controller
              name={`lines.${index}.discrepancyType`}
              control={control}
              render={({ field }) => (
                <SelectField
                  size="sm"
                  label="Problemática"
                  required
                  name={field.name}
                  value={field.value}
                  onChange={(val) => {
                    field.onChange(val);
                    // Un sobrante nunca genera nota de crédito.
                    if (val === "sobrante") {
                      setValue(`lines.${index}.qualifies`, "no");
                      setValue(`lines.${index}.creditNoteNumber`, "");
                    }
                  }}
                  onBlur={field.onBlur}
                  options={DISCREPANCY_TYPE_OPTIONS}
                  error={lineErrors?.discrepancyType?.message}
                />
              )}
            />
          </div>

          <div className="lg:col-span-2">
            <TextField
              size="sm"
              label="Cantidad"
              required
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              className="text-center font-mono"
              placeholder="0"
              error={lineErrors?.quantity?.message}
              {...register(`lines.${index}.quantity`)}
            />
          </div>

          <div className="lg:col-span-2">
            <Controller
              name={`lines.${index}.qualifies`}
              control={control}
              render={({ field: qualifiesField }) => (
                <SelectField
                  size="sm"
                  label="¿Cumple N/C?"
                  name={qualifiesField.name}
                  value={qualifiesField.value}
                  onChange={(val) => {
                    qualifiesField.onChange(val);
                    if (val !== "si") setValue(`lines.${index}.creditNoteNumber`, "");
                  }}
                  onBlur={qualifiesField.onBlur}
                  options={QUALIFIES_OPTIONS}
                  error={lineErrors?.qualifies?.message}
                />
              )}
            />
          </div>

          <div className="lg:col-span-2">
            <Controller
              name={`lines.${index}.qualifies`}
              control={control}
              render={({ field: qualifiesField }) => {
                const isQualifies = qualifiesField.value === "si";
                return (
                  <TextField
                    size="sm"
                    label="# N/C"
                    disabled={!isQualifies}
                    placeholder={isQualifies ? "NC-00124" : "Si cumple N/C"}
                    error={lineErrors?.creditNoteNumber?.message}
                    {...register(`lines.${index}.creditNoteNumber`)}
                  />
                );
              }}
            />
          </div>

          <LineStaffField
            role="dispatcher"
            index={index}
            control={control}
            register={register}
            setValue={setValue}
            error={lineErrors?.dispatcherName?.message}
          />
          <LineStaffField
            role="supervisor"
            index={index}
            control={control}
            register={register}
            setValue={setValue}
            error={lineErrors?.supervisorName?.message}
          />
        </div>
      </div>
    </div>
  );
}
