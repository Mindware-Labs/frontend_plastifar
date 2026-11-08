import { useLayoutEffect, useRef } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { TextAreaField } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import { autoResizeTextarea } from "../../../lib/autoResizeTextarea";

const MAX_LENGTH = 4000;
const WARNING_LENGTH = 3800;
const MIN_HEIGHT = 64;

interface OperationalNoteFieldProps {
  field: UseFormRegisterReturn<"note">;
  value: string;
  error: string | undefined;
}

/** «Notas operativas» de uso interno; crece con el texto. */
export function OperationalNoteField({ field, value, error }: OperationalNoteFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    autoResizeTextarea(textareaRef.current, MIN_HEIGHT);
  }, [value]);

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <FormDivider title="Uso interno" />
      <TextAreaField
        id="discrepancy-notes"
        label="Notas operativas"
        rows={2}
        className="min-h-[64px] resize-none overflow-hidden text-[12.5px] py-2"
        placeholder="Observaciones de entrega, horarios de recepción, particularidades de la carga, precinto o contenedor…"
        hint={
          <span className="flex items-center justify-between text-[11px] text-faint">
            <span>Contexto de la carga, contenedor o precinto</span>
            <span className={`tabular-nums ${value.length > WARNING_LENGTH ? "text-brand-red font-medium" : ""}`}>
              {value.length} / {MAX_LENGTH}
            </span>
          </span>
        }
        error={error}
        name={field.name}
        onBlur={field.onBlur}
        onChange={(event) => {
          void field.onChange(event);
          autoResizeTextarea(event.target, MIN_HEIGHT);
        }}
        ref={(element) => {
          field.ref(element);
          textareaRef.current = element;
          autoResizeTextarea(element, MIN_HEIGHT);
        }}
      />
    </div>
  );
}
