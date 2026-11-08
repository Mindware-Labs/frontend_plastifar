import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { autoResizeTextarea } from "../../lib/autoResizeTextarea";

interface AutoGrowTextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "onChange" | "onBlur"> {
  /** Lo que devuelve `register` de react-hook-form para este campo. */
  registration: UseFormRegisterReturn;
  minHeight: number;
  /** Cambia cuando el valor se reescribe desde fuera (borrador, recarga) para volver a medir. */
  measureKey?: unknown;
}

/** Textarea de formulario que crece con lo que se escribe, sin barra de desplazamiento propia. */
export function AutoGrowTextarea({ registration, minHeight, measureKey, ...rest }: AutoGrowTextareaProps) {
  const elementRef = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    autoResizeTextarea(elementRef.current, minHeight);
  }, [measureKey, minHeight]);

  return (
    <textarea
      {...rest}
      name={registration.name}
      onBlur={registration.onBlur}
      onChange={(event) => {
        void registration.onChange(event);
        autoResizeTextarea(event.target, minHeight);
      }}
      ref={(element) => {
        registration.ref(element);
        elementRef.current = element;
        autoResizeTextarea(element, minHeight);
      }}
    />
  );
}
