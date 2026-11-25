import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "../../../lib/portal";
import { useDialogBehavior } from "../../../hooks/useDialogBehavior";
import { useDialogMotion } from "../../../hooks/useDialogMotion";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useVisibleViewport } from "../../../hooks/useVisibleViewport";
import { prefersReducedMotion } from "../../../hooks/motion";
import { ScrollFadeArea } from "../../../components/ui/ScrollFadeArea";

// Misma curva y tiempos que el panel de comentarios de las tareas.
const APPLE_EASING = "cubic-bezier(0.32, 0.72, 0, 1)";
const ENTER_MS = 480;
const EXIT_MS = 320;

interface MotivoSplitScrimProps {
  title: string;
  eyebrow?: string;
  description?: ReactNode;
  onClose: () => void;
  isExiting?: boolean;
  onRequestClose?: () => void;
  left: ReactNode;
  /** Panel lateral de la plantilla: al pasar de null a un nodo se despliega y al volver a null se repliega. */
  right: ReactNode | null;
  footer?: ReactNode;
}

/** Diálogo del motivo con un panel lateral que se abre y cierra sin remontar el diálogo. */
/** Altura que tendrá el diálogo con el pie ya en su estado final, sin esperar a su transición. */
function finalHeight(panel: HTMLElement, footer: HTMLElement | null, open: boolean): number {
  if (!footer) return panel.offsetHeight;
  const start = { rows: open ? "1fr" : "0fr", opacity: open ? "1" : "0" };
  const end = { rows: open ? "0fr" : "1fr", opacity: open ? "0" : "1" };
  footer.style.transitionProperty = "none";
  footer.style.gridTemplateRows = end.rows;
  const height = panel.offsetHeight;
  footer.style.gridTemplateRows = start.rows;
  footer.style.opacity = start.opacity;
  void footer.offsetHeight;
  footer.style.transitionProperty = "";
  footer.style.gridTemplateRows = "";
  footer.style.opacity = "";
  return height;
}

export function MotivoSplitScrim({
  title,
  eyebrow,
  description,
  onClose,
  isExiting: externalIsExiting,
  onRequestClose: externalRequestClose,
  left,
  right,
  footer,
}: MotivoSplitScrimProps) {
  const motion = useDialogMotion(onClose, { exiting: externalIsExiting });
  const { isExiting, scrimRef, panelRef } = motion;
  const requestClose = externalRequestClose ?? motion.requestClose;
  const titleId = useId();

  // Teléfono: el telón mide solo lo visible (sin teclado), así el diálogo se acomoda sobre el teclado.
  const phone = useIsMobile(639);
  const viewport = useVisibleViewport();
  const showDescription = Boolean(description) && !(phone && viewport.keyboardOpen);

  useDialogBehavior(panelRef, requestClose);

  const open = right != null;
  const rightRef = useRef<HTMLDivElement>(null);
  const lastRight = useRef<ReactNode>(right);
  const wasOpen = useRef(open);
  const footerRef = useRef<HTMLDivElement>(null);
  const lastHeight = useRef(0);
  const [exited, setExited] = useState(!open);

  if (right != null) lastRight.current = right;
  const showRight = open || !exited;

  // Entrada y salida del panel lateral; el ancho del diálogo lo anima la transición de max-width.
  useLayoutEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    if (open) setExited(false);
    const el = rightRef.current;
    const panel = panelRef.current;
    if (!el || !panel || prefersReducedMotion()) {
      if (!open) setExited(true);
      return;
    }

    // La altura se anima desde la anterior hasta la final (con el pie ya replegado o desplegado) para que no haya salto.
    const duration = open ? ENTER_MS : EXIT_MS;
    const from = lastHeight.current;
    const to = finalHeight(panel, footerRef.current, open);
    const heightAnim =
      from > 0 && Math.abs(from - to) > 1
        ? panel.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration, easing: APPLE_EASING })
        : null;
    const hidden: Keyframe = { opacity: 0, transform: "translateX(28px)" };
    const shown: Keyframe = { opacity: 1, transform: "none" };
    const anim = el.animate(open ? [hidden, shown] : [shown, hidden], {
      duration,
      easing: APPLE_EASING,
      fill: "both",
    });
    anim.onfinish = () => {
      if (open) anim.cancel();
      else setExited(true);
    };
    return () => {
      anim.cancel();
      heightAnim?.cancel();
    };
  }, [open, panelRef]);

  // Altura vigente tras cada render: es el punto de partida de la próxima animación.
  useLayoutEffect(() => {
    lastHeight.current = panelRef.current?.offsetHeight ?? 0;
  });

  return createPortal(
    <div
      ref={scrimRef}
      inert={isExiting ? true : undefined}
      style={phone ? { top: viewport.top, height: viewport.height || undefined } : undefined}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8 backdrop-blur-[2px] max-sm:px-3 max-sm:py-3 ${
        isExiting ? "pointer-events-none" : ""
      }`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isExiting) requestClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ transitionDuration: `${open ? ENTER_MS : EXIT_MS}ms`, transitionTimingFunction: APPLE_EASING }}
        className={`plf-touch-fields flex w-full flex-col overflow-hidden rounded-xl border border-zinc-200/90 bg-white shadow-[0_12px_36px_rgba(27,27,29,0.14)] max-h-[min(100%,44rem)] transition-[max-width] ${
          open ? "max-w-6xl" : "max-w-xl"
        } ${isExiting ? "pointer-events-none" : ""}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-zinc-50/80 px-6 py-4 max-sm:px-4 max-sm:py-3">
          <div>
            {eyebrow && (
              <p className="font-heading text-[10px] font-bold uppercase tracking-[0.1em] text-faint">{eyebrow}</p>
            )}
            <h2 id={titleId} className="font-heading text-[16px] font-bold text-ink">
              {title}
            </h2>
            {showDescription && (
              <div
                key={typeof description === "string" ? description : undefined}
                className="animate-plf-header-fade mt-1 text-[12px] text-subtle"
              >
                {description}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Cerrar"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-subtle hover:bg-zinc-200/60 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Bajo lg la plantilla ocupa el lugar del formulario (que sigue montado, solo oculto) en vez de apilarse debajo. */}
        <div
          className={`relative flex min-h-0 flex-1 flex-col gap-6 px-6 py-5 lg:flex-row ${
            open ? "overflow-hidden max-lg:gap-0 max-lg:p-0" : "overflow-y-auto max-sm:px-4 max-sm:py-4 lg:overflow-hidden"
          }`}
        >
          <ScrollFadeArea
            className={`w-full lg:w-[33rem] lg:shrink-0 ${open ? "max-lg:hidden" : ""}`}
            contentClassName="-mx-1 px-1"
            indicatorRight="-0.875rem"
          >
            {left}
          </ScrollFadeArea>
          {showRight && (
            <div
              ref={rightRef}
              className={`flex min-h-0 flex-col border-line bg-white lg:-my-5 lg:-mr-6 lg:min-w-[22rem] lg:border-l lg:bg-zinc-50/60 ${
                open ? "flex-1" : "max-lg:absolute max-lg:inset-0 max-lg:z-10 lg:absolute lg:inset-y-0 lg:right-0 lg:w-[33rem]"
              }`}
            >
              {right ?? lastRight.current}
            </div>
          )}
        </div>

        {footer && (
          <div
            ref={footerRef}
            inert={open ? true : undefined}
            style={{ transitionDuration: `${open ? EXIT_MS : ENTER_MS}ms`, transitionTimingFunction: APPLE_EASING }}
            className={`grid shrink-0 transition-[grid-template-rows,opacity] ${
              open ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
            }`}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="flex items-center justify-end gap-2 border-t border-line bg-zinc-50/50 px-6 py-3.5 max-sm:px-4 max-sm:py-3">
                {footer}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
