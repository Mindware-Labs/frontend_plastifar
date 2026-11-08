import { useEffect, useState } from "react";
import type { RegisteredFormItem } from "../TaskFormsTab";

/** Formulario abierto como documento a pantalla completa; Escape vuelve a la ficha. */
export function useTaskDocumentView() {
  const [form, setForm] = useState<RegisteredFormItem | null>(null);

  useEffect(() => {
    if (!form) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setForm(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [form]);

  return [form, setForm] as const;
}
