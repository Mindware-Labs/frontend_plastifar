import { MessageSquareText, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { useDisclosureMotion } from "../../hooks/useDisclosureMotion";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useVisibleViewport } from "../../hooks/useVisibleViewport";
import { cannedApi } from "../../api/canned";
import { createPortal } from "../../lib/portal";
import type { CannedResponseResponse } from "../../types/api";
import {
  applyCannedVariables,
  type CannedVariableContext,
} from "../../lib/cannedVariables";
import { getCategoryBadgeClasses, parseCanned } from "../respuestas/cannedHelpers";

interface CannedPickerProps {
  /** Texto elegido y asunto sugerido opcional: quien lo recibe lo inserta en el editor. */
  onPick: (body: string, suggestedSubject?: string) => void;
  variableContext?: CannedVariableContext;
  /** En teléfono el botón muestra solo el icono, para ganar sitio en filas de acciones apretadas. */
  iconOnlyOnPhone?: boolean;
}

/** Teléfono: hoja anclada abajo y dentro de la pantalla (sube con el teclado), porque el panel de 380 px se recortaba. */
function CannedSheet({
  sheetRef,
  exiting,
  children,
}: {
  sheetRef: RefObject<HTMLDivElement | null>;
  exiting: boolean;
  children: ReactNode;
}) {
  const viewport = useVisibleViewport();

  return createPortal(
    <>
      <div aria-hidden className={`fixed inset-0 z-[60] bg-black/30 ${exiting ? "pointer-events-none" : ""}`} />
      {/* Capa del tamaño exacto de lo visible (sin teclado); la hoja se pega abajo dentro de ella. */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[61] flex items-end p-2"
        style={{ top: viewport.top, height: viewport.height || undefined }}
      >
        <div
          ref={sheetRef}
          role="dialog"
          aria-label="Insertar plantilla"
          aria-hidden={exiting}
          style={{ transformOrigin: "50% 100%" }}
          className={`flex max-h-[85%] w-full flex-col overflow-hidden rounded-xl border border-zinc-200/90 bg-white shadow-[0_10px_28px_-6px_rgba(0,0,0,0.18),0_2px_8px_-2px_rgba(0,0,0,0.06)] ${
            exiting ? "pointer-events-none" : "pointer-events-auto"
          }`}
        >
          {children}
        </div>
      </div>
    </>,
    document.body,
  );
}

/** Botón «Insertar plantilla» del editor: lista con filtro y orden por uso. */
export function CannedPicker({ onPick, variableContext, iconOnlyOnPhone = false }: CannedPickerProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<CannedResponseResponse[] | null>(null);
  const [filter, setFilter] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [originX, setOriginX] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { mounted, exiting, ref: popoverRef } = useDisclosureMotion<HTMLDivElement>(open, { direction: "up" });
  const phone = useIsMobile(639);

  const debouncedFilter = useDebouncedValue(filter, 250).trim();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    cannedApi
      .list({
        page: 1,
        pageSize: 100,
        search: debouncedFilter || undefined,
        sort: "usage",
      })
      .then((data) => {
        if (!cancelled) setItems(data.items);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, debouncedFilter]);

  useEffect(() => {
    if (!open) {
      setFilter("");
      setSelectedCategory("all");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    // La hoja de teléfono vive en un portal: cuenta como «dentro» igual que el panel.
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, popoverRef]);

  const parsedItems = useMemo(() => {
    return (items ?? []).map((item) => {
      const parsed = parseCanned(item.title, item.body, item.categoryName);
      return { item, ...parsed };
    });
  }, [items]);

  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    parsedItems.forEach((p) => {
      if (p.category && p.category.toLowerCase() !== "general") cats.add(p.category);
    });
    return Array.from(cats);
  }, [parsedItems]);

  const visible = useMemo(() => {
    return parsedItems.filter((p) => {
      if (selectedCategory !== "all" && p.category.toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [parsedItems, selectedCategory]);

  const ctx = variableContext ?? {};

  // Mismo contenido en el panel de escritorio y en la hoja de teléfono.
  const panelContent = (
    <>
      <div data-motion-item className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50/70 px-3 py-2">
        {/* En teléfono no se enfoca solo: abrir la lista no debe levantar el teclado. */}
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Buscar plantilla o categoría…"
          autoFocus={!phone}
          className={`min-w-0 flex-1 bg-transparent font-medium text-zinc-900 outline-none placeholder:text-zinc-400 ${
            phone ? "py-1 text-base" : "text-[12px]"
          }`}
        />
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Cerrar"
          className={`flex items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 ${
            phone ? "size-8" : "h-5 w-5"
          }`}
        >
          <X className={phone ? "size-4" : "h-3 w-3"} />
        </button>
      </div>

      {availableCategories.length > 0 && (
        <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-zinc-100 bg-zinc-50/40 px-2.5 py-1.5 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedCategory === "all"
                ? "bg-zinc-900 text-white"
                : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
            }`}
          >
            Todas
          </button>
          {availableCategories.map((cat) => {
            const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(isSelected ? "all" : cat)}
                className={`rounded-md px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-brand-red text-white font-semibold"
                    : "text-zinc-600 bg-zinc-100 hover:bg-zinc-200/70"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {/* En teléfono caben unas 4 plantillas a la vista; si hay más, la lista se desplaza. */}
      <div className={`space-y-0.5 overflow-y-auto p-1.5 ${phone ? "max-h-[15.5rem] min-h-0 flex-1" : "max-h-72"}`}>
        {items === null ? (
          <p className="px-3 py-4 text-center text-[12px] text-zinc-400">Cargando plantillas…</p>
        ) : visible.length === 0 ? (
          <p className="px-3 py-5 text-center text-[12px] text-zinc-400">
            {items.length === 0
              ? "Todavía no hay plantillas. Créalas en Correo › Plantillas de correo."
              : "Ninguna plantilla coincide con la búsqueda."}
          </p>
        ) : (
          visible.map((entry) => {
            const badge = getCategoryBadgeClasses(entry.category);
            return (
              <button
                key={entry.item.id}
                data-motion-item
                type="button"
                onClick={() => {
                  const body = applyCannedVariables(entry.cleanBody, ctx);
                  const subject = entry.suggestedSubject
                    ? applyCannedVariables(entry.suggestedSubject, ctx)
                    : undefined;
                  void cannedApi.recordUse(entry.item.id).catch(() => {});
                  onPick(body, subject);
                  setOpen(false);
                }}
                className={`flex w-full flex-col items-start rounded-lg px-2.5 text-left outline-none
                  transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-50 cursor-pointer group border border-transparent hover:border-zinc-200/80 ${
                    phone ? "py-2.5 active:bg-zinc-50" : "py-2"
                  }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-zinc-900 truncate group-hover:text-brand-red transition-colors">
                    {entry.cleanTitle}
                  </span>
                  <span className="shrink-0 font-heading text-[10px] font-bold tabular-nums text-zinc-400">
                    {entry.item.usageCount} {entry.item.usageCount === 1 ? "uso" : "usos"}
                  </span>
                </div>
                <div className="mt-0.5 flex w-full items-center gap-2">
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${badge.badge}`}
                  >
                    <span className={`size-1 rounded-full ${badge.dot}`} />
                    {entry.category}
                  </span>
                  <span className="min-w-0 truncate text-[11px] text-zinc-500">
                    {applyCannedVariables(entry.cleanBody, ctx)}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </>
  );

  return (
    <div ref={panelRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setOriginX((triggerRef.current?.offsetWidth ?? 0) / 2);
          setOpen((current) => !current);
        }}
        aria-label="Insertar plantilla"
        title="Insertar plantilla"
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white
          text-[12px] font-medium text-zinc-700 shadow-2xs outline-none
          transition-all hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900
          active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-zinc-400/20 cursor-pointer ${
            phone && iconOnlyOnPhone ? "w-8 justify-center px-0" : "px-2.5"
          }`}
      >
        <MessageSquareText className="h-3.5 w-3.5 text-zinc-500" />
        {!(phone && iconOnlyOnPhone) && "Insertar plantilla"}
      </button>

      {mounted && phone && (
        <CannedSheet sheetRef={popoverRef} exiting={exiting}>
          {panelContent}
        </CannedSheet>
      )}

      {mounted && !phone && (
        <div
          ref={popoverRef}
          aria-hidden={exiting}
          style={{ transformOrigin: `${originX}px bottom` }}
          className={`absolute bottom-full left-0 z-40 mb-2 flex w-[380px] flex-col rounded-xl border border-zinc-200/90
            bg-white shadow-[0_10px_28px_-6px_rgba(0,0,0,0.12),0_2px_8px_-2px_rgba(0,0,0,0.04)] ${exiting ? "pointer-events-none" : ""}`}
        >
          {panelContent}
        </div>
      )}
    </div>
  );
}
