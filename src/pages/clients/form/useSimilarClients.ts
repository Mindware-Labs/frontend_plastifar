import { useEffect, useState } from "react";
import { clientsApi } from "../../../api/clients";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import type { SimilarClient } from "../../../types/clients";
import { similarQueryKey } from "./clientFormModel";

interface SimilarInput {
  name: string;
  taxId: string;
  email: string;
  phone: string;
  /** La propia ficha, al editar, no cuenta como parecida. */
  excludeId?: number;
}

/** Fichas parecidas a lo escrito; avisa de un posible duplicado sin bloquear el guardado. */
export function useSimilarClients({ name, taxId, email, phone, excludeId }: SimilarInput): SimilarClient[] {
  const similarKey = useDebouncedValue(similarQueryKey(name, taxId, email, phone), 500);
  const [similar, setSimilar] = useState<{ key: string; items: SimilarClient[] } | null>(null);

  useEffect(() => {
    if (similarKey === null) return;
    const [qName, qTaxId, qEmail, qPhone] = JSON.parse(similarKey) as string[];
    let cancelled = false;
    clientsApi
      .similar({
        name: qName || undefined,
        taxId: qTaxId || undefined,
        email: qEmail || undefined,
        phone: qPhone || undefined,
        excludeId,
      })
      .then((items) => {
        if (!cancelled) setSimilar({ key: similarKey, items });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [similarKey, excludeId]);

  // Lo que respondió el servidor para otra consulta ya no aplica a lo que hay escrito.
  return similar !== null && similar.key === similarKey ? similar.items : [];
}
