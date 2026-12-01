import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, type Control, type UseFormGetValues, type UseFormSetValue } from "react-hook-form";
import { useAppleListMotion } from "../../../hooks/useAppleListMotion";
import { COMPOSER_FIELD_ENTER_MS, COMPOSER_FIELD_EXIT_MS } from "../../bandeja/useComposerFieldMotion";
import { emptyParticipant, emptyPlanRow, MAX_CAUSES, MAX_PLAN_ROWS, type HcaFormValues } from "./hcaSchema";

const ROW_MOTION = { minItems: 1, enterMs: COMPOSER_FIELD_ENTER_MS, exitMs: COMPOSER_FIELD_EXIT_MS };

type Labels = Record<string, string>;

/** Rótulo elegido en el buscador por fila (id de campo); vacío lo quita. */
function withLabel(prev: Labels, rowId: string, label: string | null): Labels {
  if (!label) {
    if (prev[rowId] === undefined) return prev;
    const next = { ...prev };
    delete next[rowId];
    return next;
  }
  return prev[rowId] === label ? prev : { ...prev, [rowId]: label };
}

/** Causas del paso 2: entre 1 y 20, con salida animada. */
export function useHcaCauses(control: Control<HcaFormValues>) {
  const fields = useFieldArray({ control, name: "causes" });
  const keys = useMemo(() => fields.fields.map((field) => field.id), [fields.fields]);
  const motion = useAppleListMotion(keys, ROW_MOTION);

  const add = () => {
    if (fields.fields.length < MAX_CAUSES) fields.append({ text: "" });
  };

  const remove = (fieldId: string) => {
    if (fields.fields.length <= 1) return;
    motion.requestRemove(fieldId, () => {
      const index = fields.fields.findIndex((f) => f.id === fieldId);
      if (index >= 0) fields.remove(index);
    });
  };

  return { fields: fields.fields, motion, add, remove };
}

/** Plan de acción del paso 3: filas, rótulos de responsable y cambio entre buscador y nombre escrito. */
export function useHcaPlanRows(
  control: Control<HcaFormValues>,
  getValues: UseFormGetValues<HcaFormValues>,
  setValue: UseFormSetValue<HcaFormValues>,
) {
  const fields = useFieldArray({ control, name: "planItems" });
  const keys = useMemo(() => fields.fields.map((field) => field.id), [fields.fields]);
  const motion = useAppleListMotion(keys, ROW_MOTION);
  const [pickLabels, setPickLabels] = useState<Labels>({});
  /** Nombre del responsable de las acciones ya guardadas, por id de servidor. */
  const [serverLabels, setServerLabels] = useState<Record<number, string>>({});

  const add = () => {
    if (fields.fields.length < MAX_PLAN_ROWS) fields.append(emptyPlanRow());
  };

  const remove = (fieldId: string) => {
    if (fields.fields.length <= 1) return;
    motion.requestRemove(fieldId, () => {
      const index = fields.fields.findIndex((f) => f.id === fieldId);
      if (index >= 0) fields.remove(index);
    });
  };

  const changeMode = (index: number, mode: "sistema" | "manual") => {
    if (getValues(`planItems.${index}.responsibleMode`) === mode) return;
    setValue(`planItems.${index}.responsibleMode`, mode, { shouldDirty: true, shouldValidate: true });
    if (mode === "manual") setValue(`planItems.${index}.responsibleStaffId`, "");
    else setValue(`planItems.${index}.responsibleManualName`, "");
  };

  /** Pone a esa persona como responsable de la acción, aunque la fila estuviera en nombre escrito. */
  const assignStaff = (index: number, staffId: string) => {
    changeMode(index, "sistema");
    setValue(`planItems.${index}.responsibleStaffId`, staffId, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
  };

  return {
    fields: fields.fields,
    replace: fields.replace,
    motion,
    add,
    remove,
    changeMode,
    assignStaff,
    pickLabels,
    pickLabel: (rowId: string, label: string | null) => setPickLabels((prev) => withLabel(prev, rowId, label)),
    serverLabels,
    setServerLabels,
  };
}

/** Participantes del paso 4: «Elaboró» fijo y los demás sin límite, con la misma entrada y salida que las causas. */
export function useHcaParticipants(
  control: Control<HcaFormValues>,
  getValues: UseFormGetValues<HcaFormValues>,
  setValue: UseFormSetValue<HcaFormValues>,
) {
  const fields = useFieldArray({ control, name: "participants" });
  const keys = useMemo(() => fields.fields.map((field) => field.id), [fields.fields]);
  const motion = useAppleListMotion(keys, ROW_MOTION);
  const [pickLabels, setPickLabels] = useState<Labels>({});
  // El borrado es diferido: se busca la fila en la lista vigente, no en la del clic.
  const fieldsRef = useRef(fields.fields);
  useEffect(() => {
    fieldsRef.current = fields.fields;
  }, [fields.fields]);

  const add = () => fields.append(emptyParticipant());

  const remove = (index: number) => {
    const fieldId = fields.fields[index]?.id;
    if (index <= 0 || !fieldId) return;
    motion.requestRemove(fieldId, () => {
      const current = fieldsRef.current.findIndex((field) => field.id === fieldId);
      if (current >= 0) fields.remove(current);
      setPickLabels((prev) => withLabel(prev, fieldId, null));
    });
  };

  const changeKind = (index: number, kind: "personal" | "manual") => {
    if (getValues(`participants.${index}.kind`) === kind) return;
    setValue(`participants.${index}.kind`, kind, { shouldDirty: true, shouldValidate: true });
    if (kind === "manual") setValue(`participants.${index}.staffId`, "");
    else setValue(`participants.${index}.name`, "");
  };

  return {
    fields: fields.fields,
    replace: fields.replace,
    add,
    remove,
    changeKind,
    motion,
    pickLabels,
    pickLabel: (rowId: string, label: string | null) =>
      setPickLabels((prev) => (label ? { ...prev, [rowId]: label } : withLabel(prev, rowId, null))),
  };
}
