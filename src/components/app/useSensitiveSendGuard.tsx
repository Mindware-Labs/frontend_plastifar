import { ShieldAlert } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { findSensitiveData, type SensitiveFinding } from "../../lib/sensitiveData";
import { ConfirmDialog } from "../ui/ConfirmDialog";

/** Recibe los tipos que la persona aceptó enviar («card,password»), o undefined si no había nada. */
type GuardedSend = (sensitiveConfirmed: string | undefined) => Promise<void> | void;

interface Pending {
  findings: SensitiveFinding[];
  send: GuardedSend;
}

/**
 * Antes de enviar revisa el texto; si encuentra datos sensibles pide confirmación explícita.
 * No bloquea: avisa, y lo que se envía tras confirmar queda anotado en la bitácora.
 */
export function useSensitiveSendGuard(): { guard: (text: string, send: GuardedSend) => void; dialog: ReactNode } {
  const [pending, setPending] = useState<Pending | null>(null);

  const guard = useCallback((text: string, send: GuardedSend) => {
    const findings = findSensitiveData(text);
    if (findings.length === 0) {
      void send(undefined);
      return;
    }
    setPending({ findings, send });
  }, []);

  const dialog = pending && (
    <ConfirmDialog
      tone="warn"
      icon={ShieldAlert}
      eyebrow="Datos sensibles"
      title="¿Enviar con datos sensibles?"
      description={
        <>
          <span className="block">Este correo parece incluir datos que no deberían viajar por correo:</span>
          <ul className="mt-2 space-y-1">
            {pending.findings.map((finding) => (
              <li key={`${finding.kind}-${finding.sample}`} className="flex items-baseline gap-2">
                <span className="font-semibold text-ink">{finding.label}</span>
                <span className="font-mono text-[12px] text-subtle">{finding.sample}</span>
              </li>
            ))}
          </ul>
          <span className="mt-2 block">
            Revísalo antes de enviar. Si lo envías igual, quedará anotado en la bitácora.
          </span>
        </>
      }
      confirmLabel="Enviar de todos modos"
      cancelLabel="Revisar el mensaje"
      onConfirm={() => pending.send([...new Set(pending.findings.map((f) => f.kind))].join(","))}
      onClose={() => setPending(null)}
    />
  );

  return { guard, dialog };
}
