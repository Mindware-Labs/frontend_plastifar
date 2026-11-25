import { useOwnNavToggle } from "../../context/mobileNav";
import { NavToggleButton } from "./NavToggleButton";

/** Hamburguesa para la cabecera de una pantalla: mientras está montada reemplaza a la franja superior global. */
export function HeaderNavToggle() {
  const nav = useOwnNavToggle(true);

  return (
    <NavToggleButton
      label={nav.pending ? "Abrir el menú (hay avisos pendientes)" : "Abrir el menú"}
      onClick={nav.openNav}
      expanded={nav.open}
      controls="mobile-nav"
      pending={nav.pending}
      size="sm"
    />
  );
}

/** Reclama la hamburguesa sin pintarla: cubre el esqueleto de carga para que la franja global no aparezca y se vaya. */
export function NavToggleClaim() {
  useOwnNavToggle(true);
  return null;
}
