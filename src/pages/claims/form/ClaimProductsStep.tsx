import { Plus, Trash2, X } from "lucide-react";
import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { ProductLookupField } from "../../../components/app/ProductLookupField";
import { TextField, type FieldState } from "../../../components/ui/Field";
import { FormLineTabStrip, formLineTabIndexAttr } from "../../../components/ui/FormLineTabStrip";
import type { TicketProductResponse } from "../../../types/api";
import { ClaimFormDivider } from "./claimFormParts";
import type { ClaimFormValues, ClaimLineValues } from "./claimSchema";

type LineField = keyof ClaimLineValues;

interface ClaimProductsStepProps {
  control: Control<ClaimFormValues>;
  register: UseFormRegister<ClaimFormValues>;
  errors: FieldErrors<ClaimFormValues>;
  lineFieldState: (index: number, field: LineField) => FieldState;
  fieldIds: string[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  ticketProducts: TicketProductResponse[] | undefined;
}

/** Cantidades de la línea: compradas, defectuosas, facturadas y recibidas. */
const QUANTITY_FIELDS: { field: Exclude<LineField, "productId" | "unitPrice">; label: string }[] = [
  { field: "unitsPurchased", label: "Compradas" },
  { field: "defectiveQuantity", label: "Defectuosas" },
  { field: "invoicedQuantity", label: "Facturados" },
  { field: "receivedQuantity", label: "Recibidos" },
];

/** Paso 3: productos reclamados en pestañas, con la ficha del activo (producto, precio y cantidades). */
export function ClaimProductsStep(props: ClaimProductsStepProps) {
  const { control, register, errors, lineFieldState, fieldIds } = props;
  const activeId = fieldIds[props.activeIndex] ?? fieldIds[0];
  const index = activeId ? fieldIds.indexOf(activeId) : 0;
  const lineErrors = errors.lines;
  const activeError = lineErrors?.[index];

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-4 animate-plf-fade text-left">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <ClaimFormDivider title="Productos reclamados" />
          <span className="shrink-0 text-xs font-medium text-zinc-400 select-none">
            {fieldIds.length} {fieldIds.length === 1 ? "producto" : "productos"}
          </span>
        </div>

        {typeof lineErrors?.message === "string" && <p className="text-[12px] text-brand-red">{lineErrors.message}</p>}

        <div className="animate-plf-tabs-in border-b border-zinc-200/80 pb-2">
          <FormLineTabStrip
            activeIndex={props.activeIndex}
            tabCount={fieldIds.length}
            trailing={
              <button
                type="button"
                onClick={props.onAdd}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-zinc-300 bg-white/60 px-2.5 py-1.5 text-xs font-medium text-zinc-600 shadow-2xs transition-all hover:border-zinc-400 hover:bg-white hover:text-zinc-900"
                title="Agregar otro producto"
              >
                <Plus className="size-3.5 text-zinc-500" />
                <span>Otro producto</span>
              </button>
            }
          >
            {fieldIds.map((id, idx) => (
              <ProductTab
                key={id}
                index={idx}
                active={idx === props.activeIndex}
                hasError={Boolean(lineErrors?.[idx])}
                removable={fieldIds.length > 1}
                onSelect={() => props.onSelect(idx)}
                onRemove={() => props.onRemove(idx)}
              />
            ))}
          </FormLineTabStrip>
        </div>
      </div>

      {activeId && (
        <div key={activeId} className="animate-plf-apple-tab">
          <div className="overflow-hidden rounded-xl border border-zinc-200/90 bg-white shadow-2xs transition-all hover:border-zinc-300">
            <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/70 px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-5.5 items-center justify-center rounded-md bg-zinc-200/80 font-heading text-xs font-bold text-zinc-700">
                  {index + 1}
                </span>
                <span className="font-heading text-xs font-bold text-zinc-800">Producto #{index + 1}</span>
              </div>
              {fieldIds.length > 1 && (
                <button
                  type="button"
                  onClick={() => props.onRemove(index)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11.5px] font-medium text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-brand-red"
                  title={`Quitar producto ${index + 1}`}
                >
                  <Trash2 className="size-3.5" />
                  <span>Quitar</span>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-4 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <div className="sm:col-span-2 lg:col-span-3">
                  <Controller
                    name={`lines.${index}.productId`}
                    control={control}
                    render={({ field }) => (
                      <ProductLookupField
                        size="sm"
                        label="Producto"
                        required
                        name={field.name}
                        value={field.value}
                        ticketProducts={props.ticketProducts}
                        onChange={(value) => field.onChange(value)}
                        onBlur={field.onBlur}
                        state={lineFieldState(index, "productId")}
                        error={activeError?.productId?.message}
                      />
                    )}
                  />
                </div>

                <div className="sm:col-span-1 lg:col-span-1">
                  <TextField
                    size="sm"
                    label="Precio unitario"
                    type="number"
                    min="0"
                    step="0.0001"
                    inputMode="decimal"
                    placeholder="0.00"
                    state={lineFieldState(index, "unitPrice")}
                    error={activeError?.unitPrice?.message}
                    {...register(`lines.${index}.unitPrice`)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {QUANTITY_FIELDS.map(({ field, label }) => (
                  <TextField
                    key={field}
                    size="sm"
                    label={label}
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0"
                    state={lineFieldState(index, field)}
                    error={activeError?.[field]?.message}
                    {...register(`lines.${index}.${field}`)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ProductTabProps {
  index: number;
  active: boolean;
  hasError: boolean;
  removable: boolean;
  onSelect: () => void;
  onRemove: () => void;
}

function ProductTab({ index, active, hasError, removable, onSelect, onRemove }: ProductTabProps) {
  return (
    <button
      type="button"
      {...formLineTabIndexAttr(index)}
      onClick={onSelect}
      className={`group relative inline-flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-all duration-150 ${
        active
          ? "border-zinc-200/90 bg-white font-semibold text-zinc-900 shadow-2xs ring-1 ring-zinc-950/5"
          : "border-transparent bg-zinc-100/80 font-medium text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-800"
      }`}
    >
      <span
        className={`flex size-4.5 items-center justify-center rounded-md font-heading text-[10px] font-bold ${
          active ? "bg-zinc-900 text-white" : "bg-zinc-200 text-zinc-600"
        }`}
      >
        {index + 1}
      </span>
      <span>Producto #{index + 1}</span>
      {hasError && <span className="size-1.5 animate-pulse rounded-full bg-brand-red" title="Tiene campos pendientes" />}
      {removable && (
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
            }
          }}
          title={`Quitar producto #${index + 1}`}
          className="-mr-1 ml-0.5 cursor-pointer rounded p-0.5 text-zinc-400 opacity-60 transition-all hover:bg-zinc-100 hover:text-brand-red group-hover:opacity-100"
        >
          <X className="size-3" />
        </span>
      )}
    </button>
  );
}
