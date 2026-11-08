import { FileText } from "lucide-react";
import { DetailCard } from "../../../../components/ui/DetailCard";

/** Observaciones internas de la ficha; no las ve el cliente. */
export function ClientNotesCard({ notes }: { notes: string | null }) {
  return (
    <DetailCard
      icon={FileText}
      title="Observaciones Internas"
      aside={<span className="text-[10.5px] font-medium text-faint bg-fill px-2 py-0.5 rounded-edge">Uso interno</span>}
    >
      <div className="p-4">
        {notes ? (
          <div className="rounded-edge border border-line bg-canvas p-3 text-[12.5px] leading-relaxed text-ink whitespace-pre-wrap font-sans">
            {notes}
          </div>
        ) : (
          <p className="text-[12.5px] text-faint italic">No hay observaciones internas registradas para este cliente.</p>
        )}
      </div>
    </DetailCard>
  );
}
