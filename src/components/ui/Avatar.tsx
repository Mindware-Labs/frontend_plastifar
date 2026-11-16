import { useCurrentRegion } from "../../hooks/useCurrentRegion";

// Celeste de la bandera de Guatemala para los avatares de esa región.
const GUATEMALA_BLUE = "#4997d0";
// Azul de la bandera dominicana: en RD va como velo translúcido, no como relleno,
// para que el fondo de la fila (hover, seleccionada) se siga viendo a través.
const RD_BLUE = "#002d62";

interface AvatarProps {
  name: string;
  /** Se conserva por compatibilidad: el color ya no depende de la persona sino de la región. */
  seed?: number;
  size?: number;
}

/**
 * Iniciales de la persona. En Guatemala van sobre el celeste de su bandera; en RD
 * sobre un velo translúcido del azul de la suya, con las iniciales en ese azul.
 */
export function Avatar({ name, size = 26 }: AvatarProps) {
  const { region } = useCurrentRegion();
  const isGuatemala = /guatemala/i.test(region?.name ?? "") || region?.taxIdLabel === "NIT";

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        background: isGuatemala ? GUATEMALA_BLUE : `color-mix(in srgb, ${RD_BLUE} 8%, transparent)`,
        color: isGuatemala ? "#fff" : RD_BLUE,
        boxShadow: isGuatemala ? undefined : `inset 0 0 0 1px color-mix(in srgb, ${RD_BLUE} 14%, transparent)`,
        fontSize: size * 0.4,
      }}
      className="flex shrink-0 items-center justify-center rounded-full font-heading font-semibold"
    >
      {initials}
    </span>
  );
}
