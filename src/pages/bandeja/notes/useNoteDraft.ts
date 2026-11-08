import { useState } from "react";
import { ApiError } from "../../../api/client";

/** Borrador de una nota interna: texto, guardado en curso y error del último intento. */
export function useNoteDraft() {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Guarda el texto sin espacios sobrantes; no hace nada si está vacío o ya se está guardando. */
  async function submit(save: (body: string) => Promise<void>) {
    const body = draft.trim();
    if (!body || busy) return;
    setBusy(true);
    setError(null);
    try {
      await save(body);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo guardar la nota");
    } finally {
      setBusy(false);
    }
  }

  return { draft, setDraft, busy, error, submit };
}
