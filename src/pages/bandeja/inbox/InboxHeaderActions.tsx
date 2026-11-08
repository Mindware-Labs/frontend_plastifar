import { Plus, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { InboxAlertsButton } from "./InboxAlertsButton";

interface InboxHeaderActionsProps {
  /** Solo en la papelera y con permiso de borrar. */
  showEmptyTrash: boolean;
  emptyTrashDisabled: boolean;
  onEmptyTrash: () => void;
  canCompose: boolean;
  onCompose: () => void;
}

/** Vaciar papelera, avisos y redactar. */
export function InboxHeaderActions({
  showEmptyTrash,
  emptyTrashDisabled,
  onEmptyTrash,
  canCompose,
  onCompose,
}: InboxHeaderActionsProps) {
  return (
    <div className="flex items-center gap-2">
      {showEmptyTrash && (
        <button
          type="button"
          onClick={onEmptyTrash}
          disabled={emptyTrashDisabled}
          title="Vaciar la papelera"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-[12.5px] font-medium text-zinc-700 shadow-2xs hover:border-zinc-300 hover:bg-zinc-50 hover:text-brand-red transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Vaciar papelera</span>
        </button>
      )}

      <InboxAlertsButton />

      {canCompose && (
        <Button size="sm" onClick={onCompose} className="h-8 gap-1.5 px-3.5 text-[12.5px] font-semibold shadow-2xs active:scale-[0.98]">
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          <span>Redactar</span>
        </Button>
      )}
    </div>
  );
}
