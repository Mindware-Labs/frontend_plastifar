import { Search, X } from "lucide-react";
import { useId } from "react";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  /** Clases extra del campo, p. ej. alto táctil y 16 px en teléfonos (evita el zoom automático de iOS). */
  inputClassName?: string;
}

/** Campo de búsqueda contextual para tablas y listados. */
export function SearchInput({ value, onChange, placeholder, className = "", inputClassName = "" }: SearchInputProps) {
  const id = useId();

  return (
    <div className={`relative ${className}`}>
      <Search
        aria-hidden
        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`w-full h-8 rounded-lg border border-zinc-200 bg-white pl-8 pr-7 text-[12.5px] text-zinc-800
          placeholder:text-faint placeholder:font-normal shadow-2xs outline-none transition-colors hover:border-zinc-300
          focus:border-zinc-400 focus:ring-2 focus:ring-zinc-400/20 [&::-webkit-search-cancel-button]:hidden
          max-sm:pr-10 max-sm:text-base ${inputClassName}`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Limpiar búsqueda"
          // Phones: the 20 px circle stays, but an invisible 40 px hit area spans from the input's right edge
          // to just past the circle; `pr-10` on the input keeps the typed text out of it.
          className="absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center
            rounded-full text-faint transition-colors hover:bg-fill hover:text-ink
            max-sm:before:absolute max-sm:before:-inset-y-2.5 max-sm:before:-left-3.5 max-sm:before:-right-1.5"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
