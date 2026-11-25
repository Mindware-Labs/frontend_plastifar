import { Archive, ArchiveRestore, ArrowLeft, LoaderCircle, Star, Trash2, type LucideIcon } from "lucide-react";
import { TaskChip } from "../../../components/app/TaskChip";
import { TicketChip } from "../../../components/app/TicketChip";
import { AssignmentControl } from "../ConversationTools";
import type { EmailDetailToolbarProps } from "./EmailDetailToolbar";
import { ticketsNote } from "./emailThread";
import { ExportConversationMenu } from "./ExportConversationMenu";
import { TicketsOriginPopover } from "./TicketsOriginPopover";
import { MOVES } from "./useEmailActions";

const BAR_BUTTON_CLASS =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-600 outline-none " +
  "transition-[background-color,transform] focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-95 active:bg-zinc-100 " +
  "disabled:cursor-not-allowed disabled:opacity-40";

function BarButton({
  icon: Icon,
  label,
  onClick,
  pending = false,
  disabled = false,
  pressed,
  className = "",
  iconClassName = "",
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  pending?: boolean;
  disabled?: boolean;
  pressed?: boolean;
  className?: string;
  iconClassName?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || pending}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={`${BAR_BUTTON_CLASS} ${className}`}
    >
      {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Icon className={`size-5 ${iconClassName}`} />}
    </button>
  );
}

/** Barra superior de la conversación en teléfono: volver a la lista y, a la derecha, destacar, mover y exportar. */
export function PhoneEmailTopBar(props: EmailDetailToolbarProps) {
  const { email, isStarred, permissions, actions } = props;
  const isInInbox = email.folder === "Inbox";

  return (
    <div className="flex h-14 shrink-0 items-center gap-0.5 border-b border-line px-1.5">
      <BarButton icon={ArrowLeft} label="Volver a la lista" onClick={props.onClose} className="text-zinc-800" />

      <div className="ml-auto flex items-center">
        {permissions.manage && (
          <BarButton
            icon={Star}
            label={isStarred ? "Quitar de destacados" : "Destacar"}
            pressed={isStarred}
            disabled={actions.starring}
            onClick={props.onToggleStar}
            iconClassName={isStarred ? "fill-amber-400 text-amber-500" : ""}
          />
        )}

        {permissions.manage && isInInbox && (
          <>
            <BarButton icon={Archive} label="Archivar" pending={actions.moving} onClick={() => props.onMove(MOVES.archivar)} />
            <BarButton
              icon={Trash2}
              label="Mover a la papelera"
              pending={actions.moving}
              onClick={() => props.onMove(MOVES.papelera)}
            />
          </>
        )}

        {permissions.manage && !isInInbox && (
          <>
            <BarButton
              icon={ArchiveRestore}
              label="Restaurar a la bandeja"
              pending={actions.moving}
              onClick={() => props.onMove(MOVES.restaurar)}
            />
            {email.folder === "Trash" && permissions.delete && (
              <BarButton
                icon={Trash2}
                label="Eliminar definitivamente"
                disabled={actions.moving}
                onClick={props.onDeleteForever}
                className="text-brand-red"
              />
            )}
          </>
        )}

        <ExportConversationMenu
          notesCount={props.exportMenu.notesCount}
          exporting={actions.exporting}
          open={props.exportMenu.open}
          onOpenChange={props.exportMenu.onOpenChange}
          onExport={props.exportMenu.onExport}
          buttonClassName="!size-11 rounded-full text-zinc-600"
        />
      </div>
    </div>
  );
}

/** Quién atiende, el ticket y las tareas vinculadas, en una tira que se desplaza en horizontal bajo el encabezado. */
export function PhoneConversationStrip(props: EmailDetailToolbarProps) {
  const { email, permissions } = props;
  const originNote = ticketsNote(email);

  return (
    <div className="no-scrollbar flex shrink-0 items-center gap-2 overflow-x-auto border-y border-line bg-zinc-50/50 px-4 py-2 [&_a]:min-h-9 [&_button]:min-h-9">
      {permissions.manage && (
        <div className="shrink-0">
          <AssignmentControl
            emailId={email.id}
            assignedStaffId={email.assignedStaffId ?? null}
            assignedStaffName={email.assignedStaffName ?? null}
            onChanged={props.onAssigned}
            onNoteAdded={props.onNoteAdded}
          />
        </div>
      )}

      <TicketChip
        ticketId={email.ticketId}
        provenance={email.origin === "Tickets" ? "thread" : "manual"}
        note={originNote}
        justCreated={props.ticket.justCreated}
        onSettled={props.ticket.onSettled}
        active={props.ticket.creating}
        onCreate={props.ticket.onCreate}
      />

      {permissions.seeLinkedTasks && (
        <TaskChip
          tasks={props.tasks.items}
          justCreatedId={props.tasks.justCreatedId}
          onSettled={props.tasks.onSettled}
          active={props.tasks.creating}
          onCreate={permissions.createTask ? props.tasks.onCreate : undefined}
        />
      )}

      {originNote && !email.ticketId && <TicketsOriginPopover note={originNote} ticketId={email.ticketId} />}
    </div>
  );
}
