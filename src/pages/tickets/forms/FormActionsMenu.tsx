import { ArrowLeftRight, ArrowUpRight, ChevronDown, MoreHorizontal, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../../components/ui/Button";
import { useDisclosureMotion } from "../../../hooks/useDisclosureMotion";
import { formDetailPath } from "./formRoutes";
import type { RegisteredFormItem } from "./formTypes";

const ITEM_CLASS =
  "flex w-full items-center gap-2.5 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors cursor-pointer text-left";
const LINK_ITEM_CLASS =
  "flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors";

interface FormActionsMenuProps {
  form: RegisteredFormItem;
  onEdit: (form: RegisteredFormItem) => void;
  onMigrate: (form: RegisteredFormItem) => void;
}

/** «Más opciones» del formulario: editar, cambiar de formato y abrir su ficha completa. */
export function FormActionsMenu({ form, onEdit, onMigrate }: FormActionsMenuProps) {
  const [open, setOpen] = useState(false);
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
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, panelRef]);

  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  const detailPath = formDetailPath(form);
  const opensInEditor = form.type === "hca" || form.type === "reclamacion";

  return (
    <div className="relative" ref={containerRef}>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen((prev) => !prev)}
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

      {mounted && (
        <div
          ref={panelRef}
          style={exiting ? { pointerEvents: "none" } : undefined}
          aria-hidden={exiting}
          className="absolute right-0 top-full mt-1.5 w-52 rounded-xl border border-zinc-200/90 bg-white/95 backdrop-blur-xs py-1 shadow-lg z-30"
        >
          <button type="button" data-motion-item onClick={run(() => onEdit(form))} className={ITEM_CLASS}>
            <Pencil className="size-3.5 text-zinc-500" />
            <span>Editar datos</span>
          </button>

          <button type="button" data-motion-item onClick={run(() => onMigrate(form))} className={ITEM_CLASS}>
            <ArrowLeftRight className="size-3.5 text-amber-600" />
            <span>Cambiar de formulario</span>
          </button>

          <div className="my-1 border-t border-zinc-100" />

          {opensInEditor || !detailPath ? (
            <button
              type="button"
              data-motion-item
              onClick={run(() => onEdit(form))}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors cursor-pointer text-left"
            >
              <span className="flex items-center gap-2.5">
                <ArrowUpRight className="size-3.5 text-zinc-500" />
                <span>{form.type === "hca" ? "Editar HCA" : "Ver ficha completa"}</span>
              </span>
            </button>
          ) : (
            <Link to={detailPath} data-motion-item onClick={() => setOpen(false)} className={LINK_ITEM_CLASS}>
              <span className="flex items-center gap-2.5">
                <ArrowUpRight className="size-3.5 text-zinc-500" />
                <span>Ver ficha completa</span>
              </span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
