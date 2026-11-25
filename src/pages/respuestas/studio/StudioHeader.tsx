import { Eye, Maximize2, Minimize2, PenLine, X } from "lucide-react";
import { dialogHeaderShellClass, dialogHeaderStackClass } from "../../../components/ui/dialogHeaderStyles";
import { SegmentedTabs } from "../../../components/ui/SegmentedTabs";
import { useIsMobile } from "../../../hooks/useIsMobile";

interface StudioHeaderProps {
  titleId: string;
  isEdit: boolean;
  activeTab: "compose" | "preview";
  onTabChange: (tab: "compose" | "preview") => void;
  isMaximized: boolean;
  onToggleMaximized: () => void;
  onClose: () => void;
}

export function StudioHeader({
  titleId,
  isEdit,
  activeTab,
  onTabChange,
  isMaximized,
  onToggleMaximized,
  onClose,
}: StudioHeaderProps) {
  const phone = useIsMobile(639);

  return (
    // Teléfono: título y cierre arriba y el control de modo a todo el ancho en su propia fila.
    <div className={`${dialogHeaderShellClass} max-sm:flex-wrap max-sm:gap-y-3 max-sm:px-4 max-sm:py-3.5`}>
      <div className={dialogHeaderStackClass}>
        <p className="font-heading text-[10px] font-bold uppercase tracking-[0.1em] text-zinc-400">
          Correo · Plantillas
        </p>
        <h2 id={titleId} className="font-heading text-[17px] font-bold tracking-[-0.01em] text-ink">
          {isEdit ? "Editar plantilla" : "Nueva plantilla"}
        </h2>
      </div>

      <div className="flex items-center gap-2 max-sm:contents">
        {/* Control segmentado para alternar Redacción / Vista previa */}
        <SegmentedTabs
          ariaLabel="Modo de trabajo"
          fullWidth={phone}
          size={phone ? "md" : "sm"}
          className="max-sm:order-3"
          activeKey={activeTab}
          items={[
            {
              key: "compose",
              label: (
                <>
                  <PenLine className="h-3.5 w-3.5" />
                  <span>Redacción</span>
                </>
              ),
              onClick: () => onTabChange("compose"),
            },
            {
              key: "preview",
              label: (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Vista previa</span>
                </>
              ),
              onClick: () => onTabChange("preview"),
            },
          ]}
        />

        <span aria-hidden className="mx-0.5 h-4 w-px bg-zinc-200 max-sm:hidden" />

        {/* Maximizar / Normal */}
        <button
          type="button"
          onClick={onToggleMaximized}
          aria-label={isMaximized ? "Restaurar tamaño normal" : "Maximizar a pantalla completa"}
          title={isMaximized ? "Restaurar ancho" : "Pantalla completa"}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-subtle outline-none transition-colors hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-red/25 max-sm:hidden"
        >
          {isMaximized ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>

        {/* Cerrar */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar estudio"
          title="Cerrar (Esc)"
          className="-mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-subtle outline-none transition-colors hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-red/25 max-sm:order-2 max-sm:-mr-2.5 max-sm:-mt-1 max-sm:size-10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
