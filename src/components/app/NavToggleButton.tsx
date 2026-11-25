import { Menu } from "lucide-react";

interface NavToggleButtonProps {
  /** Texto del botón para lectores de pantalla y tooltip. */
  label: string;
  onClick: () => void;
  expanded?: boolean;
  /** Id del panel que abre o cierra. */
  controls?: string;
  /** Punto rojo: hay correo o avisos sin leer. */
  pending?: boolean;
  size?: "md" | "sm";
}

/** Hamburguesa sin caja: solo el icono; el fondo circular aparece al pasar el mouse o al tocar. */
export function NavToggleButton({ label, onClick, expanded, controls, pending = false, size = "md" }: NavToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-expanded={expanded}
      aria-controls={controls}
      className={`relative flex shrink-0 cursor-pointer select-none items-center justify-center rounded-full text-zinc-700 outline-none transition-[background-color,color,transform] duration-150 hover:bg-zinc-100 hover:text-zinc-950 active:scale-90 active:bg-zinc-200/70 focus-visible:ring-2 focus-visible:ring-brand-red/25 motion-reduce:active:scale-100 ${
        size === "md" ? "size-10" : "size-8"
      }`}
    >
      <Menu aria-hidden className={size === "md" ? "size-[22px]" : "size-5"} strokeWidth={1.9} />
      {pending && (
        <span aria-hidden className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-brand-red ring-2 ring-white" />
      )}
    </button>
  );
}
