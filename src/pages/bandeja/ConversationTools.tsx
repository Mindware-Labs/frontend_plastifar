import { StickyNote, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "../../api/client";
import { emailsApi } from "../../api/emails";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Select, type SelectOption } from "../../components/ui/Select";
import { useAuth } from "../../context/useAuth";
import { useReceipts } from "../../context/useReceipts";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import { autoResizeTextarea } from "../../lib/autoResizeTextarea";
import type { EmailNoteResponse, StaffOptionResponse } from "../../types/api";

interface AssignWithNoteModalProps {
  targetStaffName: string;
  isSaving: boolean;
  error: string | null;
  onConfirm: (noteText: string) => Promise<void> | void;
  onClose: () => void;
}

function AssignWithNoteModal({
  targetStaffName,
  isSaving,
  error,
  onConfirm,
  onClose,
}: AssignWithNoteModalProps) {
  const [note, setNote] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { isExiting, requestClose } = useModalAnimation();
  const phone = useIsMobile(639);

  useEffect(() => {
    // La nota es opcional: en teléfono el teclado no se abre solo y tapa el diálogo.
    if (phone) return;
    setTimeout(() => {
      textareaRef.current?.focus();
      autoResizeTextarea(textareaRef.current, 64);
    }, 80);
  }, [phone]);

  function handleCancel() {
    if (!isSaving) requestClose();
  }

  function handleSubmit() {
    void onConfirm(note);
  }

  return (
    <Modal
      eyebrow="Asignación de conversación"
      touchFields
      title={`Asignar a ${targetStaffName}`}
      onClose={onClose}
      isExiting={isExiting}
      onRequestClose={handleCancel}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-lg border border-amber-200/90 bg-amber-50/70 p-3.5 text-[12.5px] shadow-2xs">
          <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="flex flex-col gap-1">
            <p className="font-heading text-[12.5px] font-bold text-amber-950">¿Deseas agregar una nota interna?</p>
            <p className="text-[12px] leading-relaxed text-amber-900/80">
              Puedes agregar una indicación o contexto para que <strong className="font-semibold text-amber-950">{targetStaffName}</strong> sepa qué hacer al recibir este correo. Este paso es opcional.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="assign-modal-note" className="font-heading text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Nota interna (opcional)
          </label>
          <textarea
            id="assign-modal-note"
            ref={textareaRef}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              autoResizeTextarea(e.target, 64);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={
              phone
                ? `Escribe una indicación o contexto para ${targetStaffName}…`
                : `Escribe una indicación o contexto para ${targetStaffName}… (Ctrl+Enter para confirmar)`
            }
            rows={3}
            maxLength={4000}
            className="w-full min-h-[80px] max-h-[220px] resize-none overflow-hidden rounded-lg border border-zinc-200
              bg-white p-3 text-[12.5px] leading-relaxed text-zinc-900 shadow-2xs outline-none transition-all placeholder:text-zinc-400
              focus:border-zinc-400 focus:ring-2 focus:ring-zinc-400/20"
          />
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span className="max-sm:hidden">Presiona Ctrl+Enter para confirmar</span>
            <span className="tabular-nums font-medium">{note.length}/4000</span>
          </div>
        </div>

        {error && <FormErrorNotice message={error} />}
      </div>

      <div className="mt-6 flex justify-end gap-2 border-t border-zinc-100 pt-4 max-sm:mt-4 max-sm:[&>*]:flex-1">
        <Button type="button" variant="ghost" size="sm" onClick={handleCancel} disabled={isSaving} className="max-sm:h-11 max-sm:border max-sm:border-zinc-200 max-sm:bg-white">
          Cancelar
        </Button>
        <Button type="button" size="sm" onClick={handleSubmit} isLoading={isSaving} className="max-sm:h-11">
          {note.trim() ? "Asignar con nota" : "Asignar sin nota"}
        </Button>
      </div>
    </Modal>
  );
}

interface AssignmentProps {
  emailId: number;
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  onChanged: (staffId: number | null, name: string | null) => void;
  onNoteAdded?: (note: EmailNoteResponse) => void;
}

/** Quien atiende la conversacion: un selector con el equipo activo y un atajo para tomarla. */
export function AssignmentControl({
  emailId,
  assignedStaffId,
  assignedStaffName,
  onChanged,
  onNoteAdded,
}: AssignmentProps) {
  const { user } = useAuth();
  const receipts = useReceipts();
  const [options, setOptions] = useState<StaffOptionResponse[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingAssignment, setPendingAssignment] = useState<{ staffId: number; staffName: string } | null>(null);

  useEffect(() => {
    emailsApi
      .staffOptions()
      .then(setOptions)
      .catch(() => setOptions([]));
  }, []);

  async function assign(staffId: number | null) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await emailsApi.assign(emailId, staffId);
      receipts.done(
        result.assignedStaffId === null
          ? { action: "asignar-correo", title: "Asignación quitada" }
          : { action: "asignar-correo", title: "Conversación asignada", detail: result.assignedStaffName ?? undefined },
      );
      onChanged(result.assignedStaffId, result.assignedStaffName);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo asignar");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmAssignment(noteText: string) {
    if (!pendingAssignment) return;
    setBusy(true);
    setError(null);
    try {
      const result = await emailsApi.assign(emailId, pendingAssignment.staffId);
      const trimmed = noteText.trim();
      if (trimmed) {
        const newNote = await emailsApi.addNote(emailId, trimmed);
        onNoteAdded?.(newNote);
      }
      receipts.done({
        action: "asignar-correo",
        title: "Conversación asignada",
        detail: result.assignedStaffName ?? undefined,
      });
      onChanged(result.assignedStaffId, result.assignedStaffName);
      setPendingAssignment(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo completar la asignación");
    } finally {
      setBusy(false);
    }
  }

  const mine = user !== null && assignedStaffId === user.staffId;

  const staffList = options
    ? assignedStaffId !== null && assignedStaffName && !options.some((o) => o.id === assignedStaffId)
      ? [...options, { id: assignedStaffId, name: assignedStaffName }]
      : options
    : assignedStaffId !== null && assignedStaffName
      ? [{ id: assignedStaffId, name: assignedStaffName }]
      : [];

  const ASSIGN_ME_VALUE = "__assign_me__";

  const selectOptions: SelectOption[] = [];

  // Atajo al inicio del desplegable: asignarme sin ocupar espacio propio junto al Select.
  if (!mine && user) {
    selectOptions.push({ value: ASSIGN_ME_VALUE, label: "Asignarme" });
  }

  selectOptions.push({ value: "", label: "Sin asignar" });

  // Opción contextual para asignación rápida al usuario actual.
  if (mine && user) {
    selectOptions.push({
      value: String(user.staffId),
      label: "Asignado a mí",
      hidden: true,
    });
  }

  // Añadimos al resto del personal (excluyendo siempre al usuario actual)
  for (const staff of staffList) {
    if (user && staff.id === user.staffId) {
      continue;
    }
    selectOptions.push({
      value: String(staff.id),
      label: staff.name,
    });
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <Select
        size="sm"
        variant="subtle"
        leftIcon={
          <UserRound
            className={`h-3.5 w-3.5 shrink-0 ${
              mine
                ? "text-brand-red"
                : assignedStaffId !== null
                  ? "text-zinc-700"
                  : "text-zinc-400"
            }`}
          />
        }
        value={assignedStaffId !== null ? String(assignedStaffId) : ""}
        disabled={busy || options === null}
        onChange={(next) => {
          if (next === ASSIGN_ME_VALUE) {
            if (user) void assign(user.staffId);
            return;
          }

          const nextId = next === "" ? null : Number(next);
          if (nextId === assignedStaffId) return;

          if (nextId === null) {
            void assign(null);
          } else {
            const target = staffList.find((s) => s.id === nextId);
            setPendingAssignment({
              staffId: nextId,
              staffName: target?.name ?? "esta persona",
            });
          }
        }}
        options={selectOptions}
        placeholder="Sin asignar"
        state={error ? "error" : "idle"}
        aria-label="Asignar la conversación"
        className="w-auto min-w-[130px] max-w-[200px]"
        buttonClassName="h-8 text-[12px] px-2.5 shadow-2xs"
      />
      {error && !pendingAssignment && <span className="truncate text-[11px] text-brand-red-dark">{error}</span>}

      {pendingAssignment && (
        <AssignWithNoteModal
          targetStaffName={pendingAssignment.staffName}
          isSaving={busy}
          error={error}
          onConfirm={handleConfirmAssignment}
          onClose={() => {
            setPendingAssignment(null);
            setError(null);
          }}
        />
      )}
    </div>
  );
}

