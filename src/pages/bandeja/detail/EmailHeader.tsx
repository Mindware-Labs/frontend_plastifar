import { PencilLine } from "lucide-react";
import type { Ref } from "react";
import { Avatar, AvatarFallback } from "../../../components/shadcn/avatar";
import { formatDateTime, initialsFromName } from "../../../lib/format";
import type { ComposingPresence, EmailDetailResponse, EmailNoteResponse } from "../../../types/api";
import { ConversationNotes, type ConversationNotesHandle } from "../ConversationNotes";

interface EmailHeaderProps {
  email: EmailDetailResponse;
  displayName: string;
  notesRef: Ref<ConversationNotesHandle>;
  onNotesCountChange: (count: number) => void;
  /** Notas traídas junto con el correo. */
  initialNotes?: EmailNoteResponse[];
  /** Otras personas que están respondiendo este correo ahora mismo. */
  composers: ComposingPresence[];
}

/** Asunto, remitente y destinatarios, notas internas, fecha y aviso de quién más está respondiendo. */
export function EmailHeader({ email, displayName, notesRef, onNotesCountChange, initialNotes, composers }: EmailHeaderProps) {
  return (
    <div className="px-4 pb-2.5 pt-2">
      <div className="flex items-start justify-between gap-3 max-sm:flex-col max-sm:gap-2">
        <div className="min-w-0 flex-1 max-sm:w-full">
          <h2 className="break-words font-heading text-[17px] font-bold leading-tight tracking-[-0.02em] text-zinc-900 max-sm:text-[19px]">
            {email.subject || "(sin asunto)"}
          </h2>

          <div className="mt-1 flex items-center gap-2 max-sm:mt-2.5 max-sm:items-start">
            <Avatar className="size-7 shrink-0 max-sm:size-9">
              <AvatarFallback className="text-[10px] max-sm:text-[12px]">{initialsFromName(displayName, email.fromEmail)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-semibold text-zinc-900 max-sm:whitespace-normal max-sm:break-words max-sm:text-[13.5px]">
                {displayName}
                {/* El nombre puede ser el propio correo: repetirlo no aporta. */}
                {displayName !== email.fromEmail && <span className="ml-1.5 font-normal text-zinc-500">{email.fromEmail}</span>}
              </p>
              <p className="truncate text-[11px] text-zinc-400 max-sm:whitespace-normal max-sm:break-words max-sm:text-[12px]">
                Para: {email.toEmails.join(", ") || "—"}
                {email.ccEmails.length > 0 && ` · CC: ${email.ccEmails.join(", ")}`}
                {(email.bccEmails ?? []).length > 0 && ` · CCO: ${email.bccEmails.join(", ")}`}
              </p>
            </div>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 flex-col items-end gap-1 max-sm:ml-0 max-sm:w-full max-sm:flex-col-reverse max-sm:items-stretch max-sm:gap-2">
          <ConversationNotes ref={notesRef} emailId={email.id} onNotesCountChange={onNotesCountChange} initialNotes={initialNotes} />
          <span className="whitespace-nowrap text-[11px] font-medium text-zinc-400 max-sm:self-start max-sm:pl-11 max-sm:text-[12px]">
            {formatDateTime(email.createdAt)}
          </span>
        </div>
      </div>

      {composers.length > 0 && (
        <div className="mt-2 flex items-center gap-2 rounded-lg border border-amber-200/90 bg-amber-50/70 px-2.5 py-1.5 text-[11.5px] text-amber-950 shadow-2xs">
          <PencilLine className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>
            <strong className="font-semibold">{composers.map((p) => p.name).join(", ")}</strong>
            {composers.length === 1 ? " está respondiendo este correo ahora mismo." : " están respondiendo este correo ahora mismo."}
          </span>
        </div>
      )}
    </div>
  );
}
