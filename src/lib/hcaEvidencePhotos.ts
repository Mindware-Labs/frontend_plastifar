import { qualityApi } from "../api/quality";
import type { ActionPlanItem } from "../types/quality";
import { isEvidencePhoto } from "./hcaEvidence";

/** Lado mayor de una foto exportada: nítida en carta sin inflar el archivo. */
const MAX_SIDE_PX = 1400;

export interface EvidencePhoto {
  id: number;
  /** Número de la acción en el plan, desde 1. */
  action: number;
  fileName: string;
  /** null si no se pudo leer. */
  image: { dataUrl: string; width: number; height: number } | null;
}

async function readPhoto(itemId: number, attachmentId: number): Promise<EvidencePhoto["image"]> {
  try {
    const { blob } = await qualityApi.planItems.evidenceImage(itemId, attachmentId);
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return { dataUrl: canvas.toDataURL("image/jpeg", 0.85), width: canvas.width, height: canvas.height };
  } catch (error) {
    console.warn("No se pudo leer una foto de evidencia:", error);
    return null;
  }
}

/** Las fotos de evidencia del plan, en orden, convertidas a JPEG para los documentos exportables. */
export async function loadEvidencePhotos(planItems: ActionPlanItem[]): Promise<EvidencePhoto[]> {
  const photos: EvidencePhoto[] = [];
  // De una en una: varias fotos grandes decodificadas a la vez agotan la memoria del teléfono.
  for (const [index, item] of planItems.entries()) {
    for (const file of item.attachments.filter(isEvidencePhoto)) {
      photos.push({ id: file.id, action: index + 1, fileName: file.fileName, image: await readPhoto(item.id, file.id) });
    }
  }
  return photos;
}
