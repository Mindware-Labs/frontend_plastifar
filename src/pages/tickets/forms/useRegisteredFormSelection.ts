import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { RegisteredFormItem } from "./formTypes";

/** Formulario visible entre los registrados, la dirección del cambio y la apertura por `?form=<clave>&openForm=1`. */
export function useRegisteredFormSelection(
  registeredForms: RegisteredFormItem[],
  onOpenEditor: (form: RegisteredFormItem) => void,
) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const [searchParams, setSearchParams] = useSearchParams();

  // Va antes que el efecto de `?form=` para que, en el mismo render, gane la clave pedida por la URL.
  useEffect(() => {
    if (registeredForms.length === 0) {
      setSelectedKey(null);
      return;
    }
    if (!selectedKey || !registeredForms.some((f) => f.key === selectedKey)) {
      setSelectedKey(registeredForms[0].key);
    }
  }, [registeredForms, selectedKey]);

  const openEditor = useEffectEvent(onOpenEditor);
  useEffect(() => {
    const formKey = searchParams.get("form");
    if (!formKey || registeredForms.length === 0) return;
    const target = registeredForms.find((f) => f.key === formKey);
    if (!target) return;
    setSelectedKey(formKey);
    const shouldOpenEditor = searchParams.get("openForm") === "1";
    const next = new URLSearchParams(searchParams);
    next.delete("form");
    next.delete("openForm");
    setSearchParams(next, { replace: true });
    if (shouldOpenEditor) openEditor(target);
  }, [searchParams, registeredForms, setSearchParams]);

  const activeForm = useMemo(
    () => (selectedKey && registeredForms.find((f) => f.key === selectedKey)) || registeredForms[0] || null,
    [selectedKey, registeredForms],
  );
  const activeIndex = Math.max(
    0,
    registeredForms.findIndex((f) => f.key === activeForm?.key),
  );

  const select = (key: string) => {
    if (activeForm && key !== activeForm.key && registeredForms.length > 1) {
      const currentIndex = registeredForms.findIndex((f) => f.key === activeForm.key);
      const nextIndex = registeredForms.findIndex((f) => f.key === key);
      if (currentIndex >= 0 && nextIndex >= 0 && nextIndex !== currentIndex) {
        setDirection(nextIndex > currentIndex ? "forward" : "backward");
      }
    }
    setSelectedKey(key);
  };

  return { activeForm, activeIndex, direction, select };
}
