import { Download, FileText, LoaderCircle, StickyNote, type LucideIcon } from "lucide-react";
import { useEffect } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "../../../components/shadcn/popover";
import { Button } from "../../../components/shadcn/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../components/shadcn/tooltip";
import { TOOL_BUTTON_CLASS } from "./detailStyles";

interface ExportConversationMenuProps {
  notesCount: number;
  exporting: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExport: (includeNotes: boolean) => void;
  /** Clases extra del botón, p. ej. un tamaño táctil en teléfono. */
  buttonClassName?: string;
}

/** Exportar la conversación a PDF; si hay notas internas, se elige si incluirlas. */
export function ExportConversationMenu({ notesCount, exporting, open, onOpenChange, onExport, buttonClassName = "" }: ExportConversationMenuProps) {
  // Se cierra al hacer clic fuera o con Escape, también sobre el iframe del cuerpo.
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-slot='popover-content']") || target?.closest("[data-slot='popover-trigger']")) return;
      onOpenChange(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onOpenChange(false);
    }
    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  const exportWith = (includeNotes: boolean) => {
    onOpenChange(false);
    onExport(includeNotes);
  };

  const icon = exporting ? <LoaderCircle className="size-4 animate-spin text-brand-red" /> : <Download className="size-4" />;

  if (notesCount === 0) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={`${TOOL_BUTTON_CLASS} ${buttonClassName}`}
            disabled={exporting}
            onClick={() => exportWith(false)}
            aria-label="Exportar conversación (PDF)"
          >
            {icon}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{exporting ? "Exportando…" : "Exportar conversación (PDF)"}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <Tooltip open={open ? false : undefined}>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`${TOOL_BUTTON_CLASS} ${buttonClassName}`}
              disabled={exporting}
              aria-label="Exportar conversación (PDF)"
            >
              {icon}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        {!open && <TooltipContent>Exportar conversación (PDF)</TooltipContent>}
      </Tooltip>

      <PopoverContent
        align="end"
        sideOffset={6}
        className="w-68 p-1.5 shadow-lg border-zinc-200/90 rounded-xl"
        onPointerDownOutside={() => onOpenChange(false)}
        onInteractOutside={() => onOpenChange(false)}
        onEscapeKeyDown={() => onOpenChange(false)}
      >
        <div className="px-2.5 py-1.5 border-b border-zinc-100">
          <p className="text-[11px] font-semibold text-zinc-900">Exportar PDF</p>
          <p className="text-[10.5px] text-zinc-500">Elige qué incluir en el documento</p>
        </div>

        <div className="p-1 space-y-0.5">
          <ExportOption
            icon={StickyNote}
            iconClass="text-amber-600"
            title="Con notas internas"
            detail={`Incluye mensajes y ${notesCount} ${notesCount === 1 ? "nota interna" : "notas internas"}.`}
            disabled={exporting}
            onClick={() => exportWith(true)}
          />
          <ExportOption
            icon={FileText}
            iconClass="text-zinc-500"
            title="Sin notas internas"
            detail="Solo correos oficiales, ideal para clientes o externos."
            disabled={exporting}
            onClick={() => exportWith(false)}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface ExportOptionProps {
  icon: LucideIcon;
  iconClass: string;
  title: string;
  detail: string;
  disabled: boolean;
  onClick: () => void;
}

function ExportOption({ icon: Icon, iconClass, title, detail, disabled, onClick }: ExportOptionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left outline-none transition-colors hover:bg-zinc-100/70 focus-visible:bg-zinc-100 cursor-pointer disabled:opacity-50"
    >
      <Icon className={`size-4 mt-0.5 shrink-0 ${iconClass}`} />
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-medium text-zinc-800 group-hover:text-zinc-900">{title}</p>
        <p className="text-[10.5px] text-zinc-400 leading-tight mt-0.5">{detail}</p>
      </div>
    </button>
  );
}
