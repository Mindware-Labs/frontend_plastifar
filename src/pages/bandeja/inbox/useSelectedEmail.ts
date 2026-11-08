import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

/** Conversación abierta en el panel de lectura. */
export function useSelectedEmail() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [params, setParams] = useSearchParams();

  // Un aviso del sistema trae el correo en la URL: se abre y la marca se borra para no reabrirlo al recargar.
  const requestedId = Number(params.get("correo")) || null;
  if (requestedId !== null && requestedId !== selectedId) setSelectedId(requestedId);

  useEffect(() => {
    if (requestedId !== null) setParams({}, { replace: true });
  }, [requestedId, setParams]);

  return [selectedId, setSelectedId] as const;
}
