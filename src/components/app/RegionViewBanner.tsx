import { Eye } from "lucide-react";
import { useRegions } from "../../hooks/useRegions";

/** Aviso fijo mientras un supervisor ve otra región: en todas las pantallas, también las que no tienen pestañas (fase 4). */
export function RegionViewBanner() {
  const { viewing, home, homeCode, switchTo } = useRegions();
  if (!viewing || !homeCode) return null;

  return (
    <div
      role="status"
      className="mx-3 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-card border border-warn/30 bg-warn/10 px-3.5 py-2 text-[12.5px] text-ink lg:mx-4"
    >
      <span className="inline-flex items-center gap-2">
        <Eye className="h-4 w-4 text-warn" />
        <span>
          Viendo <strong className="font-semibold">{viewing.name}</strong> · solo lectura
        </span>
      </span>
      <button
        type="button"
        onClick={() => switchTo(homeCode)}
        className="rounded-md border border-line bg-white px-2.5 py-1 text-[12px] font-medium text-ink shadow-2xs hover:bg-zinc-50"
      >
        Volver a {home?.name ?? homeCode}
      </button>
    </div>
  );
}
