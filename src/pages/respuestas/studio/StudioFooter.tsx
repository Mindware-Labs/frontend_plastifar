import { Send } from "lucide-react";
import { Button } from "../../../components/ui/Button";

interface StudioFooterProps {
  isEdit: boolean;
  isSubmitting: boolean;
  canSave: boolean;
  onCancel: () => void;
  onSave: () => void;
}

export function StudioFooter({ isEdit, isSubmitting, canSave, onCancel, onSave }: StudioFooterProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-white px-6 py-3.5 max-sm:px-4 max-sm:pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
      <div className="hidden items-center gap-1.5 text-[11.5px] text-zinc-400 sm:flex">
        <kbd className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600">
          Ctrl
        </kbd>
        <span>+</span>
        <kbd className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600">
          Enter
        </kbd>
        <span className="ml-1">para guardar rápidamente</span>
      </div>

      <div className="ml-auto flex items-center gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="button" onClick={onSave} isLoading={isSubmitting} disabled={!canSave}>
          <Send className="h-3.5 w-3.5" />
          {isEdit ? "Guardar cambios" : "Crear plantilla"}
        </Button>
      </div>
    </div>
  );
}
