import { useState } from "react";
import { useFieldArray, type Control } from "react-hook-form";
import { useAppleListMotion } from "../../../hooks/useAppleListMotion";
import type { DiscrepancyFormValues, DiscrepancyLineValues } from "./discrepancySchema";

/** Líneas del paso 2: alta, baja animada y cuál está a la vista. */
export function useDiscrepancyLines(control: Control<DiscrepancyFormValues>, newLine: () => DiscrepancyLineValues) {
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const [activeLineIndex, setActiveLineIndex] = useState(0);
  const safeActiveIndex = Math.min(activeLineIndex, Math.max(0, fields.length - 1));
  const motion = useAppleListMotion(
    fields.map((field) => field.id),
    { minItems: 1, enterMs: 440, exitMs: 400 },
  );

  const addLine = () => {
    const nextIndex = fields.length;
    append(newLine());
    setActiveLineIndex(nextIndex);
  };

  const removeLine = (index: number) => {
    if (fields.length <= 1) return;
    const field = fields[index];
    if (!field) return;
    motion.requestRemove(field.id, () => {
      remove(index);
      setActiveLineIndex((current) => {
        if (current === index) return Math.max(0, index - 1);
        return current > index ? current - 1 : current;
      });
    });
  };

  return { fields, activeLineIndex, safeActiveIndex, setActiveLineIndex, motion, addLine, removeLine };
}
