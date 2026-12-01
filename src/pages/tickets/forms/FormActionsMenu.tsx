import { ArrowLeftRight, ChevronDown, MoreHorizontal, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../../components/ui/Button";
import { useDisclosureMotion } from "../../../hooks/useDisclosureMotion";
import { createPortal } from "../../../lib/portal";
import type { RegisteredFormItem } from "./formTypes";

const ITEM_CLASS =
  "flex w-full items-center gap-2.5 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors cursor-pointer text-left";

const MENU_WIDTH = 208;
const VIEWPORT_GUTTER = 8;

interface FormActionsMenuProps {
  form: RegisteredFormItem;
  onEdit: (form: RegisteredFormItem) => void;
  onMigrate: (form: RegisteredFormItem) => void;
}

/** «Más opciones» del formulario: editar y cambiar de formato. */
export function FormActionsMenu({ form, onEdit, onMigrate }: FormActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number; originX: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { mounted, exiting, ref: panelRef } = useDisclosureMotion<HTMLDivElement>(open);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: PointerEvent) {
      const target = e.target as Node;
      if (containerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    // Es un panel fijo: si la página se desplaza o cambia de tamaño, se cierra en vez de quedarse flotando.
    function handleViewportChange(e: Event) {
      if (e.target instanceof Node && panelRef.current?.contains(e.target)) return;
      setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [open, panelRef]);

  // El panel se alinea al borde derecho del botón, pero nunca sale de la pantalla (el botón puede caer en cualquier fila).
  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const left = Math.max(VIEWPORT_GUTTER, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - VIEWPORT_GUTTER));
    setAnchor({ top: rect.bottom + 6, left, originX: rect.left + rect.width / 2 - left });
    setOpen(true);
  }

  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <div className="relative" ref={containerRef}>
      <Button
        size="sm"
        variant="secondary"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        className="gap-1.5"
        title="Más opciones del formulario"
      >
        <MoreHorizontal className="size-3.5 text-zinc-600" />
        <span>Más opciones</span>
        <ChevronDown
          className={`size-3 text-zinc-400 transition-transform duration-280 ease-plf-spring motion-reduce:transition-none ${
            open ? "rotate-180 text-zinc-700" : "group-hover:text-zinc-600"
          }`}
        />
      </Button>

      {mounted &&
        anchor &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            style={{
              position: "fixed",
              top: anchor.top,
              left: anchor.left,
              width: MENU_WIDTH,
              transformOrigin: `${anchor.originX}px top`,
              ...(exiting ? { pointerEvents: "none" } : null),
            }}
            aria-hidden={exiting}
            className="z-[60] rounded-xl border border-zinc-200/90 bg-white/95 backdrop-blur-xs py-1 shadow-lg"
          >
            <button type="button" data-motion-item onClick={run(() => onEdit(form))} className={ITEM_CLASS}>
              <Pencil className="size-3.5 text-zinc-500" />
              <span>Editar datos</span>
            </button>

            <button type="button" data-motion-item onClick={run(() => onMigrate(form))} className={ITEM_CLASS}>
              <ArrowLeftRight className="size-3.5 text-amber-600" />
              <span>Cambiar de formulario</span>
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}
