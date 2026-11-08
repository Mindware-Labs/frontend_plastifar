import { useState } from "react";
import { useFieldArray, type Control } from "react-hook-form";
import { emptyClaimLine, type ClaimFormValues } from "./claimSchema";

/** Productos reclamados del paso 3: alta, baja y cuál está a la vista. */
export function useClaimLines(control: Control<ClaimFormValues>) {
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const [activeLineIndex, setActiveLineIndex] = useState(0);
  const safeActiveIndex = Math.min(activeLineIndex, Math.max(0, fields.length - 1));

  const addLine = () => {
    append(emptyClaimLine());
    setActiveLineIndex(fields.length);
  };

  const removeLine = (index: number) => {
    if (fields.length <= 1) return;
    remove(index);
    setActiveLineIndex((current) => {
      if (current === index) return Math.max(0, index - 1);
      return current > index ? current - 1 : current;
    });
  };

  return { fields, safeActiveIndex, setActiveLineIndex, addLine, removeLine };
}
