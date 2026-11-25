import { Link } from "react-router-dom";
import { useMobileNav } from "../../context/mobileNav";
import { Logo } from "../Logo";
import { NavToggleButton } from "./NavToggleButton";

/**
 * Bajo lg la barra lateral está oculta: hamburguesa a la izquierda, isotipo exactamente al centro y un hueco igual a la derecha.
 * Solo se pinta en pantallas que no llevan la hamburguesa en su propia fila superior (como la lista de tickets en teléfono).
 */
export function MobileTopBar() {
  const { open, openNav, pending } = useMobileNav();

  return (
    <header className="no-print grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-zinc-200/80 bg-white px-1.5 lg:hidden print:hidden">
      <NavToggleButton
        label={pending ? "Abrir el menú (hay avisos pendientes)" : "Abrir el menú"}
        onClick={openNav}
        expanded={open}
        controls="mobile-nav"
        pending={pending}
      />

      <Link
        to="/bandeja"
        title="Plastifar · Ir a Bandeja"
        className="flex size-10 items-center justify-center rounded-full outline-none transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-95 active:opacity-80 focus-visible:ring-2 focus-visible:ring-brand-red/20 motion-reduce:active:scale-100"
      >
        <Logo variant="isotipo" height={28} />
      </Link>

      <span aria-hidden />
    </header>
  );
}
