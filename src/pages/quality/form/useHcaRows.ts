import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, type Control, type UseFormGetValues, type UseFormSetValue } from "react-hook-form";
import { prefersReducedMotion } from "../../../hooks/motion";
import { useAppleListMotion } from "../../../hooks/useAppleListMotion";
import { COMPOSER_FIELD_ENTER_MS, COMPOSER_FIELD_EXIT_MS } from "../../bandeja/useComposerFieldMotion";
import { emptyParticipant, emptyPlanRow, MAX_CAUSES, MAX_PARTICIPANTS, MAX_PLAN_ROWS, type HcaFormValues } from "./hcaSchema";

const LIST_ROW_REMOVE_MS = 280;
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

  return {
    fields: fields.fields,
    replace: fields.replace,
    motion,
    add,
    remove,
    changeMode,
    pickLabels,
    pickLabel: (rowId: string, label: string | null) => setPickLabels((prev) => withLabel(prev, rowId, label)),
    serverLabels,
    setServerLabels,
  };
}

/** Participantes del paso 4: «Elaboró» fijo y, como mucho, otro; quitarlo se anima antes de borrar la fila. */
export function useHcaParticipants(
  control: Control<HcaFormValues>,
  getValues: UseFormGetValues<HcaFormValues>,
  setValue: UseFormSetValue<HcaFormValues>,
) {
  const fields = useFieldArray({ control, name: "participants" });
  const [pickLabels, setPickLabels] = useState<Labels>({});
  const [removingIds, setRemovingIds] = useState<Set<string>>(() => new Set());
  const [enteringIds, setEnteringIds] = useState<Set<string>>(() => new Set());
  const prevIdsRef = useRef<string[] | null>(null);
  const removeTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const timers = removeTimersRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  // Las filas recién agregadas (no las que llegan al cargar) entran con animación.
  useEffect(() => {
    const ids = fields.fields.map((field) => field.id);
    const previous = prevIdsRef.current;
    prevIdsRef.current = ids;
    if (previous === null) return;
    const added = ids.filter((id) => !previous.includes(id));
    if (added.length === 0 || prefersReducedMotion()) return;
    setEnteringIds((prev) => new Set([...prev, ...added]));
  }, [fields.fields]);

  const forgetLabel = (rowId: string) => setPickLabels((prev) => withLabel(prev, rowId, null));

  const add = () => {
    if (fields.fields.length < MAX_PARTICIPANTS) fields.append(emptyParticipant());
  };

  const remove = (index: number) => {
    if (index <= 0) return;
    const fieldId = fields.fields[index]?.id;
    if (!fieldId) {
      fields.remove(index);
      return;
    }
    if (removingIds.has(fieldId)) return;
    if (prefersReducedMotion()) {
      fields.remove(index);
      forgetLabel(fieldId);
      return;
    }
    setRemovingIds((prev) => new Set(prev).add(fieldId));
    const timer = setTimeout(() => {
      const currentIndex = fields.fields.findIndex((field) => field.id === fieldId);
      if (currentIndex >= 0) fields.remove(currentIndex);
      setRemovingIds((prev) => {
        const next = new Set(prev);
        next.delete(fieldId);
        return next;
      });
      forgetLabel(fieldId);
      removeTimersRef.current.delete(fieldId);
    }, LIST_ROW_REMOVE_MS);
    removeTimersRef.current.set(fieldId, timer);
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
    removingIds,
    enteringIds,
    pickLabels,
    pickLabel: (rowId: string, label: string | null) =>
      setPickLabels((prev) => (label ? { ...prev, [rowId]: label } : withLabel(prev, rowId, null))),
  };
}
