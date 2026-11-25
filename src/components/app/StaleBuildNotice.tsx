import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

/** Con una versión vieja abierta, exportar o abrir visores falla en silencio: aquí se avisa y se ofrece recargar. */
export function StaleBuildNotice() {
  const [stale, setStale] = useState(false);

  useEffect(() => {
    const onPreloadError = () => setStale(true);
    window.addEventListener("vite:preloadError", onPreloadError);
    return () => window.removeEventListener("vite:preloadError", onPreloadError);
  }, []);

  if (!stale) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto flex max-w-md items-center gap-3 rounded-xl bg-zinc-900 px-4 py-3 text-[13px] text-white shadow-lg"
    >
      <span className="min-w-0 flex-1">Hay una versión nueva de Plastifar. Recarga la página para seguir.</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-100"
      >
        <RefreshCw className="size-3.5" />
        Recargar
      </button>
    </div>
  );
}
