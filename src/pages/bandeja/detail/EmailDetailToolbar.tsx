import { Archive, ArchiveRestore, Star, Trash2, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { TaskChip } from "../../../components/app/TaskChip";
import { TicketChip } from "../../../components/app/TicketChip";
import { Button } from "../../../components/shadcn/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../components/shadcn/tooltip";
import type { EmailDetailResponse, EmailNoteResponse } from "../../../types/api";
import type { EmailLinkedTask } from "../../../types/tasks";
import { AssignmentControl } from "../ConversationTools";
import { MailToolbarIconButton } from "../MailToolbarIconButton";
import { RegionMoveButton } from "../../../components/app/RegionMoveDialog";
import { TOOL_BUTTON_CLASS } from "./detailStyles";
import { ticketsNote } from "./emailThread";
import { ExportConversationMenu } from "./ExportConversationMenu";
import { TicketsOriginPopover } from "./TicketsOriginPopover";
import { MOVES, type MoveKind } from "./useEmailActions";

interface EmailDetailToolbarProps {
  email: EmailDetailResponse;
  isStarred: boolean;
  permissions: { manage: boolean; delete: boolean; seeLinkedTasks: boolean; createTask: boolean };
  actions: { moving: boolean; starring: boolean; exporting: boolean };
  onToggleStar: () => void;
  onMove: (kind: MoveKind) => void;
  onDeleteForever: () => void;
  onAssigned: (staffId: number | null, name: string | null) => void;
  onNoteAdded: (note: EmailNoteResponse) => void;
  ticket: { justCreated: boolean; creating: boolean; onSettled: () => void; onCreate: () => void };
  tasks: { items: EmailLinkedTask[]; justCreatedId: number | null; creating: boolean; onSettled: () => void; onCreate: () => void };
  exportMenu: { notesCount: number; open: boolean; onOpenChange: (open: boolean) => void; onExport: (includeNotes: boolean) => void };
  onClose: () => void;
}

/** Barra del correo: destacar y mover a la izquierda; asignación, ticket, tareas, exportar y cerrar a la derecha. */
export function EmailDetailToolbar(props: EmailDetailToolbarProps) {
  const { email, isStarred, permissions, actions } = props;
  const isInInbox = email.folder === "Inbox";
  const originNote = ticketsNote(email);

  return (
    <div className="flex h-10 shrink-0 items-center px-2">
      <div className="flex items-center gap-1">
        {permissions.manage && (
          <ToolbarTip label={isStarred ? "Quitar de destacados" : "Destacar"}>
            <MailToolbarIconButton
              variant="ghost"
              size="icon"
              pending={false}
              disabled={actions.starring}
              buttonClassName={`${TOOL_BUTTON_CLASS} ${isStarred ? "text-amber-500 hover:text-amber-600" : ""}`}
              onClick={props.onToggleStar}
              aria-label={isStarred ? "Quitar de destacados" : "Destacar"}
            >
              <Star className={`h-4 w-4 ${isStarred ? "fill-amber-400 text-amber-500" : ""}`} />
            </MailToolbarIconButton>
          </ToolbarTip>
        )}

        {permissions.manage && isInInbox && (
          <>
            <MoveButton icon={Archive} label="Archivar" pending={actions.moving} onClick={() => props.onMove(MOVES.archivar)} />
            <MoveButton icon={Trash2} label="Mover a la papelera" pending={actions.moving} onClick={() => props.onMove(MOVES.papelera)} />
          </>
        )}
        {permissions.manage && !isInInbox && (
          <>
            <MoveButton
              icon={ArchiveRestore}
              label="Restaurar a la bandeja"
              pending={actions.moving}
              onClick={() => props.onMove(MOVES.restaurar)}
            />
            {email.folder === "Trash" && permissions.delete && (
              <ToolbarTip label="Eliminar definitivamente">
                <Button
                  variant="ghost"
                  size="icon"
                  className={`${TOOL_BUTTON_CLASS} hover:text-brand-red-dark`}
                  disabled={actions.moving}
                  onClick={props.onDeleteForever}
                >
                  <Trash2 />
                </Button>
              </ToolbarTip>
            )}
          </>
        )}

        {originNote && !email.ticketId && <TicketsOriginPopover note={originNote} ticketId={email.ticketId} />}
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        {/* La conversación de un ticket se corrige con el ticket (división Guatemala, fase 4). */}
        {!email.ticketId && (
          <RegionMoveButton kind="conversation" id={email.id} subject="esta conversación" onMoved={props.onClose} />
        )}
        {permissions.manage && (
          <AssignmentControl
            emailId={email.id}
            assignedStaffId={email.assignedStaffId ?? null}
            assignedStaffName={email.assignedStaffName ?? null}
            onChanged={props.onAssigned}
            onNoteAdded={props.onNoteAdded}
          />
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

        <span aria-hidden className="mx-0.5 h-4 w-px shrink-0 bg-line" />

        <ExportConversationMenu
          notesCount={props.exportMenu.notesCount}
          exporting={actions.exporting}
          open={props.exportMenu.open}
          onOpenChange={props.exportMenu.onOpenChange}
          onExport={props.exportMenu.onExport}
        />

        <ToolbarTip label="Cerrar el correo">
          <Button variant="ghost" size="icon" className={TOOL_BUTTON_CLASS} onClick={props.onClose}>
            <X />
          </Button>
        </ToolbarTip>
      </div>
    </div>
  );
}

function ToolbarTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function MoveButton({ icon: Icon, label, pending, onClick }: { icon: LucideIcon; label: string; pending: boolean; onClick: () => void }) {
  return (
    <ToolbarTip label={label}>
      <MailToolbarIconButton
        variant="ghost"
        size="icon"
        pending={pending}
        buttonClassName={TOOL_BUTTON_CLASS}
        onClick={onClick}
        aria-label={label}
      >
        <Icon />
      </MailToolbarIconButton>
    </ToolbarTip>
  );
}
