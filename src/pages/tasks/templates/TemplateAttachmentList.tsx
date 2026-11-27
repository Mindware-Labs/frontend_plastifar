import { Button } from "../../../components/ui/Button";
import type { TaskTemplateAttachment } from "../../../types/tasks";

interface TemplateAttachmentListProps {
  attachments: TaskTemplateAttachment[];
  removed: number[];
  onChange: (removed: number[]) => void;
}

/** Adjuntos ya guardados de la plantilla; se quitan al guardar. */
export function TemplateAttachmentList({ attachments, removed, onChange }: TemplateAttachmentListProps) {
  return (
    <ul className="space-y-1 text-[11.5px] text-zinc-600">
      {attachments.map((attachment) => {
        const marked = removed.includes(attachment.id);
        return (
          <li key={attachment.id} className="flex items-center justify-between gap-2">
            <span className={`truncate ${marked ? "text-zinc-400 line-through" : ""}`}>{attachment.fileName}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(marked ? removed.filter((id) => id !== attachment.id) : [...removed, attachment.id])}
            >
              {marked ? "Conservar" : "Eliminar al guardar"}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
