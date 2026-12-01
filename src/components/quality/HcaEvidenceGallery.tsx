import { useQuery } from "@tanstack/react-query";
import { Expand, FileText } from "lucide-react";
import { useState } from "react";
import { qualityApi } from "../../api/quality";
import { isEvidencePhoto, isEvidenceVideo } from "../../lib/hcaEvidence";
import { formatBytes } from "../../lib/format";
import { AttachmentPreviewModal } from "../../pages/bandeja/AttachmentPreviewModal";
import type { ActionPlanItem, PlanItemAttachment } from "../../types/quality";

/** Fotos, videos y archivos de evidencia por acción; nada si el plan no tiene adjuntos. */
export function HcaEvidenceGallery({ planItems }: { planItems: ActionPlanItem[] }) {
  const [preview, setPreview] = useState<{ item: ActionPlanItem; index: number } | null>(null);
  const withFiles = planItems.map((item, index) => ({ item, number: index + 1 })).filter(({ item }) => item.attachments.length > 0);
  if (withFiles.length === 0) return null;

  return (
    <div className="space-y-4 text-left">
      {withFiles.map(({ item, number }) => (
        <div key={item.id}>
          <p className="mb-2 text-[11.5px] leading-snug text-zinc-600">
            <span className="font-semibold text-zinc-900">Acción {number}.</span> {item.description}
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {item.attachments.map((file, index) => (
              <EvidenceTile key={file.id} itemId={item.id} file={file} onOpen={() => setPreview({ item, index })} />
            ))}
          </div>
        </div>
      ))}
      {preview && (
        <AttachmentPreviewModal
          sourceId={preview.item.id}
          attachments={preview.item.attachments}
          index={preview.index}
          loadLink={(attachmentId, download) => qualityApi.planItems.evidenceLink(preview.item.id, attachmentId, download)}
          onIndexChange={(index) => setPreview({ item: preview.item, index })}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}

function EvidenceTile({ itemId, file, onOpen }: { itemId: number; file: PlanItemAttachment; onOpen: () => void }) {
  const video = isEvidenceVideo(file);
  const photo = !video && isEvidencePhoto(file);
  // El enlace firmado dura unos minutos: se pide al mostrar y no se renueva a media reproducción.
  const link = useQuery({
    queryKey: ["hca-evidence-link", itemId, file.id],
    queryFn: () => qualityApi.planItems.evidenceLink(itemId, file.id),
    enabled: video || photo,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const url = link.data?.url;

  return (
    <figure className={`min-w-0 overflow-hidden rounded-lg border border-zinc-200 bg-white ${video ? "col-span-2" : ""}`}>
      {video ? (
        <div className="flex aspect-video items-center justify-center bg-zinc-900">
          {url ? (
            <video src={url} controls preload="metadata" playsInline className="size-full" aria-label={file.fileName} />
          ) : (
            <span className="text-[11px] text-zinc-300">{link.isError ? "No se pudo cargar el video" : "Cargando video…"}</span>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Abrir ${file.fileName}`}
          className="flex aspect-video w-full cursor-pointer items-center justify-center bg-zinc-50 outline-none focus-visible:ring-2 focus-visible:ring-brand-red/25"
        >
          {photo && url ? (
            <img src={url} alt={file.fileName} loading="lazy" className="size-full object-cover" />
          ) : photo ? (
            <span className="text-[11px] text-faint">{link.isError ? "No se pudo cargar la foto" : "Cargando foto…"}</span>
          ) : (
            <FileText className="size-6 text-zinc-400" aria-hidden />
          )}
        </button>
      )}
      <figcaption className="flex items-center gap-2 px-2 py-1.5">
        <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-zinc-700" title={file.fileName}>
          {file.fileName}
        </span>
        <span className="shrink-0 text-[10.5px] tabular-nums text-faint">{formatBytes(file.sizeBytes)}</span>
        <button
          type="button"
          onClick={onOpen}
          title="Ver en grande o descargar"
          aria-label={`Ver en grande ${file.fileName}`}
          className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-faint hover:bg-zinc-100 hover:text-zinc-800"
        >
          <Expand className="size-3" />
        </button>
      </figcaption>
    </figure>
  );
}
