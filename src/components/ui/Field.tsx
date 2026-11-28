import { AlertCircle, Check, Eye, EyeOff } from "lucide-react";
import {
  forwardRef,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { autoResizeTextarea } from "../../lib/autoResizeTextarea";
import {
  controlBase,
  controlSizes,
  stateClasses,
  type ControlSize,
  type FieldState,
} from "./fieldStyles";
import { DatePicker, type DatePickerProps } from "./DatePicker";
import { LookupSelect, type LookupSelectProps } from "./LookupSelect";
import { Select, type SelectOption } from "./Select";

/**
 * Controles de formulario del panel: misma gramatica que las tablas — etiqueta
 * en versalita de la cara de titulos (Onest), radio `--radius-edge`, filete
 * gris y foco en `brand-red`.
 *
 * El estado del campo es explicito y visible: reposo, error (borde rojo + mensaje
 * con icono) y correcto (borde verde 348 C + palomita). Nunca se pinta "correcto"
 * antes de que la persona haya tocado el campo: corregir en silencio es una cosa,
 * regañar por adelantado es otra.
 */
export type { FieldState } from "./fieldStyles";

interface ShellProps {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
}

function FieldShell({ id, label, error, hint, required, children }: ShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="font-heading text-[11.5px] font-semibold text-faint"
      >
        {label}
        {required && <span className="ml-1 text-brand-red">*</span>}
      </label>

      {children}

      {error && (
        <p
          id={`${id}-error`}
          className="animate-plf-shake flex items-start gap-1.5 text-[11px] font-medium leading-snug text-brand-red-dark"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
          {/* El error se lee entero: recortado con «…» escondía justo la parte
              que dice qué corregir. */}
          <span className="min-w-0 break-words">{error}</span>
        </p>
      )}
      {/* La pista sobrevive al error: describe la regla, y es justo cuando el
          campo falla cuando hace falta leerla. Ademas mantiene vivo el id que
          aria-describedby referencia. */}
      {hint && (
        <p id={`${id}-hint`} className="text-[11.5px] leading-relaxed text-faint">
          {hint}
        </p>
      )}
    </div>
  );
}

/**
 * El error no reemplaza a la pista: FieldShell muestra uno u otro, pero cuando
 * hay pista se anuncian ambos ids si el nodo existe. Devolver solo el error
 * dejaba a quien usa lector de pantalla sin la regla que acaba de incumplir.
 */
function describedBy(id: string, error?: string, hint?: ReactNode) {
  const ids = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  error?: string;
  hint?: ReactNode;
  state?: FieldState;
  /**
   * El tamano de la CASA, no el atributo `size` de HTML.
   *
   * Se omite el nativo a proposito: en un `<input>` es un numero —cuantos
   * caracteres caben— y los componentes escriben `size="sm"`. Sin el `Omit`,
   * TypeScript acepta uno y rechaza el otro segun el dia.
   */
  size?: ControlSize;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, state = "idle", size = "md", id, className = "", required, ...props },
  ref,
) {
  const generated = useId();
  const fieldId = id ?? props.name ?? generated;
  const resolved: FieldState = error ? "error" : state;

  return (
    <FieldShell id={fieldId} label={label} error={error} hint={hint} required={required}>
      <div className="relative">
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={resolved === "error"}
          aria-describedby={describedBy(fieldId, error, hint)}
          className={`${controlBase} ${stateClasses[resolved]} ${controlSizes[size]} px-3
            placeholder:text-faint max-sm:text-base ${resolved === "valid" ? "pr-9" : ""} ${className}`}
          {...props}
        />
        {resolved === "valid" && (
          <Check
            aria-hidden
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-green"
          />
        )}
      </div>
    </FieldShell>
  );
});

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  error?: string;
  hint?: ReactNode;
  state?: FieldState;
}

/** Campo de contrasena con interruptor de visibilidad; el resto, igual que TextField. */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(
    { label, error, hint, state = "idle", id, className = "", required, ...props },
    ref,
  ) {
    const generated = useId();
    const [visible, setVisible] = useState(false);
    const fieldId = id ?? props.name ?? generated;
    const resolved: FieldState = error ? "error" : state;

    return (
      <FieldShell id={fieldId} label={label} error={error} hint={hint} required={required}>
        <div className="relative">
          <input
            ref={ref}
            id={fieldId}
            type={visible ? "text" : "password"}
            aria-invalid={resolved === "error"}
            aria-describedby={describedBy(fieldId, error, hint)}
            className={`${controlBase} ${stateClasses[resolved]} ${controlSizes.md} pl-3 pr-10
              placeholder:text-faint max-sm:text-base ${className}`}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            // Fuera del recorrido con Tab: es una ayuda visual, no un paso del formulario.
            tabIndex={-1}
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center
              rounded-edge text-subtle transition-colors hover:bg-fill hover:text-ink"
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </FieldShell>
    );
  },
);

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  hint?: ReactNode;
  state?: FieldState;
  /** md en formularios estandar; sm para secciones densas (varios selects por fila). */
  size?: ControlSize;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  wrapValue?: boolean;
  id?: string;
  name?: string;
}

/** Campo desplegable: etiqueta y validacion del formulario sobre el Select propio. */
export function SelectField({
  label,
  value,
  onChange,
  onBlur,
  options,
  placeholder,
  error,
  hint,
  state = "idle",
  size = "md",
  required,
  disabled,
  searchable,
  wrapValue,
  id,
  name,
}: SelectFieldProps) {
  const generated = useId();
  const fieldId = id ?? name ?? generated;
  const resolved: FieldState = error ? "error" : state;

  return (
    <FieldShell id={fieldId} label={label} error={error} hint={hint} required={required}>
      <Select
        id={fieldId}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        options={options}
        placeholder={placeholder}
        size={size}
        state={resolved}
        disabled={disabled}
        searchable={searchable}
        wrapValue={wrapValue}
        aria-invalid={resolved === "error"}
        aria-describedby={describedBy(fieldId, error, hint)}
      />
    </FieldShell>
  );
}

interface LookupFieldProps extends Omit<LookupSelectProps, "aria-invalid" | "aria-describedby"> {
  label: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  name?: string;
}

/**
 * Campo de búsqueda contra el servidor, con la misma etiqueta y validación que
 * `SelectField`. Se usa donde el catálogo no tiene tope --clientes y personal--
 * y por eso no cabe en un desplegable cargado de antemano.
 */
export function LookupField({
  label,
  error,
  hint,
  state = "idle",
  required,
  id,
  name,
  ...props
}: LookupFieldProps) {
  const generated = useId();
  const fieldId = id ?? name ?? generated;
  const resolved: FieldState = error ? "error" : state;

  return (
    <FieldShell id={fieldId} label={label} error={error} hint={hint} required={required}>
      <LookupSelect
        {...props}
        id={fieldId}
        state={resolved}
        aria-invalid={resolved === "error"}
        aria-describedby={describedBy(fieldId, error, hint)}
      />
    </FieldShell>
  );
}

export interface DateFieldProps extends Omit<DatePickerProps, "id"> {
  label: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  state?: FieldState;
  id?: string;
  name?: string;
}

/**
 * Campo de selección de fecha interactivo de Plastifar envuelto en FieldShell
 * con soporte para validación, estado y presets rápidos.
 */
export function DateField({
  label,
  error,
  hint,
  required,
  state = "idle",
  id,
  name,
  ...props
}: DateFieldProps) {
  const generated = useId();
  const fieldId = id ?? name ?? generated;
  const resolved: FieldState = error ? "error" : state;

  return (
    <FieldShell id={fieldId} label={label} error={error} hint={hint} required={required}>
      <DatePicker
        {...props}
        id={fieldId}
        error={error}
        state={resolved}
      />
    </FieldShell>
  );
}

/** Clase compartida: crece con el texto, sin scroll interno ni asa de redimensionar. */
export const TEXTAREA_AUTO_GROW_CLASS = "min-h-0 resize-none overflow-hidden";

/** Altura mínima de una línea con `py-2.5` y `text-[13px] leading-relaxed`. */
export const TEXTAREA_ONE_LINE_MIN_PX = 44;

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Empieza en una línea y crece con el contenido (sin scroll interno). */
  autoGrow?: boolean;
  minHeightPx?: number;
}

/**
 * Texto largo con la misma gramatica que TextField: etiqueta versalita, filete
 * gris, foco rojo y el error debajo, en su campo. No lleva estado "correcto":
 * una palomita verde junto a un parrafo de causa raiz no dice nada util.
 */
export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  function TextAreaField(
    {
      label,
      error,
      hint,
      id,
      className = "",
      required,
      rows = 3,
      autoGrow = false,
      minHeightPx = TEXTAREA_ONE_LINE_MIN_PX,
      onChange,
      value,
      ...props
    },
    ref,
  ) {
    const generated = useId();
    const fieldId = id ?? props.name ?? generated;
    const innerRef = useRef<HTMLTextAreaElement | null>(null);

    const resize = useCallback(
      (element: HTMLTextAreaElement | null) => {
        if (autoGrow) autoResizeTextarea(element, minHeightPx);
      },
      [autoGrow, minHeightPx],
    );

    const mergeRef = useCallback(
      (element: HTMLTextAreaElement | null) => {
        innerRef.current = element;
        if (typeof ref === "function") ref(element);
        else if (ref) ref.current = element;
        resize(element);
      },
      [ref, resize],
    );

    useLayoutEffect(() => {
      resize(innerRef.current);
    }, [resize, value]);

    return (
      <FieldShell id={fieldId} label={label} error={error} hint={hint} required={required}>
        <textarea
          ref={mergeRef}
          id={fieldId}
          rows={autoGrow ? 1 : rows}
          value={value}
          aria-invalid={error !== undefined}
          aria-describedby={describedBy(fieldId, error, hint)}
          onChange={(event) => {
            onChange?.(event);
            resize(event.target);
          }}
          className={`w-full rounded-edge border bg-white px-3 py-2.5 text-[13px] leading-relaxed
            text-ink outline-none transition-colors placeholder:text-faint max-sm:text-base
            ${
              error
                ? "border-brand-red bg-brand-red/[0.02] focus:ring-3 focus:ring-brand-red/10"
                : "border-line-strong hover:border-hairline-hover focus:border-brand-red focus:ring-3 focus:ring-brand-red/10"
            } ${autoGrow ? TEXTAREA_AUTO_GROW_CLASS : ""} ${className}`}
          {...props}
        />
      </FieldShell>
    );
  },
);

interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  description?: ReactNode;
}

/** Casilla como fila completa: el bloque entero es el area de click. */
export const CheckboxField = forwardRef<HTMLInputElement, CheckboxFieldProps>(
  function CheckboxField({ label, description, id, className = "", disabled, ...props }, ref) {
    const generated = useId();
    const fieldId = id ?? props.name ?? generated;

    return (
      <label
        htmlFor={fieldId}
        className={`flex cursor-pointer items-start gap-2.5 rounded-edge border border-line px-3 py-2.5
          transition-colors hover:border-line-strong hover:bg-canvas
          has-checked:border-brand-red/35 has-checked:bg-brand-red/[0.03]
          has-disabled:cursor-not-allowed has-disabled:opacity-60 has-disabled:hover:bg-transparent
          ${className}`}
      >
        <input
          ref={ref}
          id={fieldId}
          type="checkbox"
          disabled={disabled}
          className="mt-px h-4 w-4 shrink-0 rounded-edge border-line-strong accent-brand-red"
          {...props}
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-[13px] font-medium leading-tight text-ink">{label}</span>
          {description && (
            <span className="text-[11.5px] leading-relaxed text-faint">{description}</span>
          )}
        </span>
      </label>
    );
  },
);
