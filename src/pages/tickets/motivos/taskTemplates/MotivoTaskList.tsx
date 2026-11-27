import { ListPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { AppleMotionBlock } from "../../../../components/ui/AppleMotionBlock";
import { useAppleListMotion } from "../../../../hooks/useAppleListMotion";
import type { TicketTopicTaskTemplateResponse } from "../../../../types/api";
import { assigneeLabel, type PendingTaskTemplate } from "./taskTemplateModel";

const ICON_BUTTON =
  "inline-flex size-7 max-sm:size-9 cursor-pointer items-center justify-center rounded-md text-zinc-500 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25";

interface RowProps {
  position: number;
  title: string;
  detail: string;
  pending?: boolean;
  onEdit: () => void;
  onRemove: () => void;
}

function Row({ position, title, detail, pending = false, onEdit, onRemove }: RowProps) {
  return (
    <div className="flex items-center gap-2.5 px-3 py-2">
      <span
        aria-hidden
        className={`flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tabular-nums ${
          pending ? "border border-dashed border-zinc-300 text-zinc-500" : "bg-zinc-100 text-zinc-600"
        }`}
      >
        {position}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-semibold text-ink" title={title}>
          {title}
        </span>
        <span className="block truncate text-[11.5px] text-subtle">{detail}</span>
      </span>
      <span className="flex shrink-0 gap-0.5">
        <button type="button" aria-label={`Editar ${title}`} title="Editar" onClick={onEdit} className={`${ICON_BUTTON} hover:bg-zinc-100 hover:text-ink`}>
          <Pencil className="size-3.5" />
        </button>
        <button type="button" aria-label={`Quitar ${title}`} title="Quitar del motivo" onClick={onRemove} className={`${ICON_BUTTON} hover:bg-red-50 hover:text-brand-red`}>
          <Trash2 className="size-3.5" />
        </button>
      </span>
    </div>
  );
}

interface MotivoTaskListProps {
  items: TicketTopicTaskTemplateResponse[];
  pending: PendingTaskTemplate[];
  onAdd: () => void;
  onEdit: (item: TicketTopicTaskTemplateResponse) => void;
  onRemove: (id: number) => void;
  onEditPending: (clientKey: string) => void;
  onRemovePending: (clientKey: string) => void;
}

/** Tareas que genera el motivo: las guardadas, las que esperan al alta y el acceso para añadir otra. */
export function MotivoTaskList({ items, pending, onAdd, onEdit, onRemove, onEditPending, onRemovePending }: MotivoTaskListProps) {
  const rows = [
    ...items.map((item) => ({
      key: `saved-${item.id}`,
      pending: false,
      title: item.title,
      detail: [
        assigneeLabel(item.assigneeMode, item.assignedStaffName),
        item.isActive ? item.slaPolicyName : "Plantilla oculta",
      ]
        .filter(Boolean)
        .join(" · "),
      onEdit: () => onEdit(item),
      remove: () => onRemove(item.id),
    })),
    ...pending.map((item) => ({
      key: item.clientKey,
      pending: true,
      title: item.title,
      detail: `${assigneeLabel(item.assigneeMode)} · se guarda con el motivo`,
      onEdit: () => onEditPending(item.clientKey),
      remove: () => onRemovePending(item.clientKey),
    })),
  ];
  const motion = useAppleListMotion(
    rows.map((row) => row.key),
    { minItems: 0 },
  );

  return (
    <div className="overflow-hidden rounded-card border border-line bg-white">
      {rows.length === 0 ? (
        <p className="plf-results-in flex items-center gap-2.5 px-3 py-3 text-[12px] text-subtle">
          <ListPlus aria-hidden className="size-4 shrink-0 text-faint" />
          Los tickets con este motivo no crean tareas todavía.
        </p>
      ) : (
        <ul>
          {rows.map((row, index) => (
            <li key={row.key} inert={motion.isExiting(row.key)} className="border-b border-line-soft last:border-b-0">
              <AppleMotionBlock phase={motion.phaseFor(row.key)}>
                <Row
                  pending={row.pending}
                  position={index + 1}
                  title={row.title}
                  detail={row.detail}
                  onEdit={row.onEdit}
                  onRemove={() => motion.requestRemove(row.key, row.remove)}
                />
              </AppleMotionBlock>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={onAdd}
        className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 border-t border-line-soft bg-canvas/60 text-[12px] font-semibold text-zinc-700 outline-none transition-colors hover:bg-brand-red/5 hover:text-brand-red focus-visible:bg-brand-red/5 focus-visible:text-brand-red"
      >
        <Plus aria-hidden className="size-3.5" />
        Añadir tarea
      </button>
    </div>
  );
}
