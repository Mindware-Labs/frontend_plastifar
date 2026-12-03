import { Link } from "react-router-dom";
import type { AssignmentItem } from "../../../types/assignments";
import { PriorityCell } from "../../tickets/ticketCells";
import { assignmentPath } from "./assignmentListModel";
import { AssignmentDate, AssignmentStatusCell, KindMark, NewMark } from "./assignmentCells";

/** Tarjeta de una asignación para teléfono; toda la tarjeta abre el ticket. */
export function AssignmentCard({ item, done, linkState }: { item: AssignmentItem; done: boolean; linkState: unknown }) {
  return (
    <Link
      to={assignmentPath(item)}
      state={linkState}
      className="block min-w-0 rounded-card border border-line bg-white p-3.5 shadow-card outline-none focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.99]"
    >
      <span className="flex items-center gap-2">
        <KindMark kind={item.kind} />
        {item.isNew && <NewMark />}
        <span className="font-mono text-[12px] font-medium text-brand-gray">{item.ticketNumber}</span>
        <span className="ml-auto">
          <AssignmentStatusCell item={item} />
        </span>
      </span>

      <span className="mt-2.5 line-clamp-2 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
        {item.title}
      </span>
      <span className="mt-1 line-clamp-1 break-words text-[12.5px] text-subtle">
        {item.kind === "task" ? item.ticketSubject : (item.clientName ?? "Sin cliente")}
      </span>

      <span className="mt-3 flex items-end justify-between gap-3 border-t border-line-soft pt-2.5">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-subtle">
          {item.priority && <PriorityCell priority={item.priority} />}
          <span className="truncate">{item.departmentName}</span>
        </span>
        <span className="shrink-0 text-right">
          <AssignmentDate item={item} done={done} />
        </span>
      </span>
    </Link>
  );
}
