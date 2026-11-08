import { useEffect, useState } from "react";

const REVEAL_MS = 480;

/** Tras enviar, el panel vacío entra con una animación breve; `reveal` dura lo que esa animación. */
export function useEmptyPaneReveal() {
  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    if (!reveal) return;
    const timer = window.setTimeout(() => setReveal(false), REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [reveal]);

  return [reveal, () => setReveal(true)] as const;
}
