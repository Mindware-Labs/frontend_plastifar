import { Check, ChevronDown, Globe2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useDisclosureMotion } from "../../hooks/useDisclosureMotion";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useMenuKeyboard } from "../../hooks/useMenuKeyboard";
import { useRegions } from "../../hooks/useRegions";
import { createPortal } from "../../lib/portal";

const MENU_WIDTH = 220;

/** Siglas de cada región en teléfono, donde el nombre completo no cabe en la cabecera. */
const SHORT_LABELS: Record<string, string> = { RD: "DOM", GT: "GTM" };

function shortRegionLabel(code: string, name: string) {
  return SHORT_LABELS[code.toUpperCase()] ?? name.slice(0, 3).toUpperCase();
}

/** Selector de región de un supervisor (fase 4): un solo botón que abre el menú para cambiar la región de todo el panel. */
export function RegionTabs() {
  const phone = useIsMobile(639);
  const { regions, canSupervise, activeCode, switchTo } = useRegions();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number; originX: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { mounted, exiting, ref: panelRef, snap } = useDisclosureMotion<HTMLDivElement>(open);
  const handleMenuKeyDown = useMenuKeyboard(panelRef, open);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function handleViewportChange(event: Event) {
      const target = event.target;
      if (target instanceof Node && panelRef.current?.contains(target)) return;
      setOpen(false);
      snap();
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
  }, [open, snap, panelRef]);

  if (!canSupervise || regions.length < 2 || !activeCode) return null;

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const left = Math.max(8, rect.right - MENU_WIDTH);
    setAnchor({ top: rect.bottom + 6, left, originX: rect.left + rect.width / 2 - left });
    setOpen(true);
  }

  const activeName = regions.find((region) => region.code === activeCode)?.name ?? activeCode;

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={mounted ? panelId : undefined}
        aria-label={`Región (activa: ${activeName})`}
        title="Cambiar de región"
        className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 max-sm:px-2 text-[12.5px] font-medium shadow-2xs transition-colors duration-150 outline-none select-none cursor-pointer focus-visible:ring-2 focus-visible:ring-brand-red/25 ${
          open
            ? "border-zinc-200 bg-white text-zinc-900"
            : "border-zinc-200/80 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
        }`}
      >
        <Globe2 className="h-3.5 w-3.5 shrink-0 text-brand-red" />
        <span className="whitespace-nowrap">{phone ? shortRegionLabel(activeCode, activeName) : activeName}</span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 text-zinc-400 transition-transform duration-280 ease-plf-spring motion-reduce:transition-none ${open ? "rotate-180 text-zinc-700" : ""}`}
        />
      </button>

      {mounted &&
        anchor &&
        createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="menu"
            aria-label="Región"
            aria-hidden={exiting}
            onKeyDown={handleMenuKeyDown}
            style={{
              position: "fixed",
              top: anchor.top,
              left: anchor.left,
              width: MENU_WIDTH,
              transformOrigin: `${anchor.originX}px top`,
            }}
            className={`z-[60] flex flex-col gap-0.5 rounded-lg border border-zinc-200/90
              bg-white p-1 shadow-[0_10px_28px_-6px_rgba(0,0,0,0.12),0_2px_8px_-2px_rgba(0,0,0,0.04)] ${
                exiting ? "pointer-events-none" : ""
              }`}
          >
            <div data-motion-item className="select-none px-2.5 pt-1.5 pb-1 text-[11px] font-medium text-faint">
              Cambiar de región
            </div>
            {regions.map((region) => {
              const isActive = region.code === activeCode;
              return (
                <button
                  key={region.code}
                  data-motion-item
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  onClick={() => {
                    switchTo(region.code);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand-red/25 ${
                    isActive
                      ? "bg-zinc-100 font-semibold text-zinc-900"
                      : "font-medium text-zinc-700 hover:bg-zinc-100/80 hover:text-zinc-900"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Globe2 className={`h-3.5 w-3.5 ${isActive ? "text-brand-red" : "text-faint"}`} aria-hidden />
                    {region.name}
                  </span>
                  {isActive ? <Check className="size-3.5 shrink-0 text-zinc-600" aria-hidden /> : null}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
