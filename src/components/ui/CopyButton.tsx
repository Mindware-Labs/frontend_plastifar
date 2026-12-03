import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { copyText } from "../../lib/clipboard";

const baseClass =
  "inline-flex h-5 w-5 items-center justify-center rounded hover:text-zinc-700 hover:bg-zinc-100 transition-colors";

interface CopyButtonProps {
  text: string;
  label?: string;
  /** Color del icono en reposo; por defecto `text-faint`. */
  toneClassName?: string;
  /** Clases que se suman al final de las base (p. ej. "cursor-pointer"). */
  className?: string;
}

/** Copia el texto al portapapeles y muestra un check durante 1,5 s. */
export function CopyButton({ text, label = "Copiar", toneClassName = "text-faint", className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toned = `${baseClass} ${toneClassName}`;

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const copy = async () => {
    if (!(await copyText(text))) return;
    setCopied(true);
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        void copy();
      }}
      className={className ? `${toned} ${className}` : toned}
    >
      {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}
