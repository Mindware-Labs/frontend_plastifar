import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { ChoiceTileGroup } from "../../../components/ui/ChoiceTileGroup";
import { SelectField, TextField, type FieldState } from "../../../components/ui/Field";
import { FormSection } from "../../../components/ui/FormSection";
import type { Plant } from "../../../types/settings";
import { DEFECT_MOMENT_OPTIONS, type claimAreaOptions, type plantTileOptions } from "./claimOptions";
import type { ClaimFormValues } from "./claimSchema";

interface ClaimDetailsStepProps {
  control: Control<ClaimFormValues>;
  register: UseFormRegister<ClaimFormValues>;
  errors: FieldErrors<ClaimFormValues>;
  stateOf: (field: keyof ClaimFormValues) => FieldState;
  topicOptions: { value: string; label: string }[];
  /** El motivo elegido es «Otros»: se pide el detalle y el momento del defecto baja a su propia fila. */
  showReasonOther: boolean;
  /** null mientras carga el catálogo de plantas. */
  plants: Plant[] | null;
  plantOptions: ReturnType<typeof plantTileOptions>;
  areaOptions: ReturnType<typeof claimAreaOptions>;
}

/** Paso 2: sección II (motivo, momento del defecto, plantas, áreas y referencias del pedido). */
export function ClaimDetailsStep(props: ClaimDetailsStepProps) {
  const { control, register, errors, stateOf, topicOptions, showReasonOther, plants } = props;

  return (
    <div className="flex flex-col gap-3 animate-plf-fade text-left">
      <FormSection title="II. Sobre la reclamación">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Controller
            name="topicId"
            control={control}
            render={({ field }) => (
              <SelectField
                size="sm"
                label="Motivo del reclamo"
                required
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder={topicOptions.length === 0 ? "Cargando motivos…" : "Elige uno"}
                options={topicOptions}
                state={stateOf("topicId")}
                error={errors.topicId?.message}
              />
            )}
          />
          {showReasonOther ? (
            <TextField
              size="sm"
              label="Otros (especifique)"
              required
              placeholder="Qué se reclama"
              state={stateOf("reasonOther")}
              error={errors.reasonOther?.message}
              {...register("reasonOther")}
            />
          ) : (
            <DefectMomentField control={control} error={errors.defectFoundDuring?.message} />
          )}
        </div>

        {showReasonOther && <DefectMomentField control={control} error={errors.defectFoundDuring?.message} />}

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-stretch">
          <Controller
            name="plantIds"
            control={control}
            render={({ field }) => (
              <div className="flex min-h-0 w-full min-w-0 flex-1">
                <ChoiceTileGroup
                  legend="Planta involucrada"
                  required
                  columns={1}
                  listViewportItems={4}
                  searchPlaceholder="Buscar planta o país…"
                  emptySearchLabel="Ninguna planta coincide con la búsqueda."
                  selectionNoun={{ one: "planta", other: "plantas" }}
                  loading={plants === null}
                  loadingLabel="Cargando plantas…"
                  emptyLabel={
                    plants !== null && plants.length === 0
                      ? "No hay plantas en el catálogo. Cárgalas en Configuración › Plantas antes de registrar la reclamación."
                      : undefined
                  }
                  options={props.plantOptions}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.plantIds?.message}
                />
              </div>
            )}
          />

          <Controller
            name="affectedAreas"
            control={control}
            render={({ field }) => (
              <div className="flex min-h-0 w-full min-w-0 flex-1">
                <ChoiceTileGroup
                  legend="Área afectada"
                  required
                  columns={1}
                  listViewportItems={4}
                  reserveSearchSlot
                  selectionNoun={{ one: "área", other: "áreas" }}
                  options={props.areaOptions}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.affectedAreas?.message}
                />
              </div>
            )}
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <TextField
            size="sm"
            label="Fecha de producción (# lote)"
            placeholder="Como viene en el empaque"
            state={stateOf("productionLot")}
            error={errors.productionLot?.message}
            {...register("productionLot")}
          />
          <TextField
            size="sm"
            label="Factura"
            placeholder="Ej. B0100004471"
            state={stateOf("invoiceRef")}
            error={errors.invoiceRef?.message}
            {...register("invoiceRef")}
          />
          <TextField
            size="sm"
            label="Número de PO"
            placeholder="Orden de compra"
            state={stateOf("poNumber")}
            error={errors.poNumber?.message}
            {...register("poNumber")}
          />
        </div>
      </FormSection>
    </div>
  );
}

function DefectMomentField({ control, error }: { control: Control<ClaimFormValues>; error: string | undefined }) {
  return (
    <Controller
      name="defectFoundDuring"
      control={control}
      render={({ field }) => (
        <SelectField
          size="sm"
          label="Defecto identificado durante"
          name={field.name}
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          placeholder="Sin indicar"
          options={DEFECT_MOMENT_OPTIONS}
          error={error}
        />
      )}
    />
  );
}
