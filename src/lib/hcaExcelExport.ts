import type { ActionPlanItem, CorrectiveActionSheet } from "../types/quality";
import { qualityApi } from "../api/quality";
import { formatDay } from "./dates";
import { caseReferenceColumnLabel } from "./formCaseReference";
import { isEvidencePhoto, isEvidenceVideo } from "./hcaEvidence";
import { loadEvidencePhotos } from "./hcaEvidencePhotos";
import { hcaProductLabel } from "./hcaForm109";

export async function downloadWorkbook(wb: any, filename: string): Promise<void> {
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Letra de las plantillas oficiales (PF-FOR-034, 068 y 291). */
const DOCUMENT_FONT = "Trebuchet MS";

/** La plantilla 109 trae celdas en Arial: todo el libro sale con la letra de los demás formatos, sin tocar tamaños. */
function applyDocumentFont(wb: any): void {
  const withFont = (font: any) => ({ ...font, name: DOCUMENT_FONT, family: 2, scheme: undefined });
  wb.eachSheet((ws: any) => {
    ws.eachRow({ includeEmpty: true }, (row: any) => {
      row.eachCell({ includeEmpty: true }, (cell: any) => {
        // Copia del estilo: la plantilla comparte el mismo objeto entre celdas.
        cell.style = { ...cell.style, font: withFont(cell.font) };
        const runs = cell.value?.richText;
        if (runs) cell.value = { richText: runs.map((run: any) => ({ ...run, font: withFont(run.font) })) };
      });
    });
  });
}

/** Ancho máximo de una foto en el anexo y alto en px de un renglón de 15 pt. */
const ANNEX_PHOTO_PX = 520;
const ROW_PX = 20;

/** Anexo en hoja aparte, sin tocar la plantilla: fotos incrustadas y los videos por su nombre. */
async function addEvidenceSheet(wb: any, items: ActionPlanItem[]): Promise<void> {
  const photos = await loadEvidencePhotos(items);
  const videos = items.flatMap((item, index) =>
    item.attachments.filter(isEvidenceVideo).map((file) => `Acción ${index + 1}. Video disponible en el sistema: ${file.fileName}`),
  );
  if (photos.length === 0 && videos.length === 0) return;

  const ws = wb.addWorksheet("Evidencias", {
    pageSetup: { orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  ws.getColumn(1).width = 90;
  let row = 1;
  const write = (text: string, bold = false) => {
    const cell = ws.getCell(`A${row}`);
    cell.value = text;
    cell.font = { name: "Trebuchet MS", size: bold ? 11 : 10, bold };
    cell.alignment = { wrapText: true, vertical: "top" };
    row += 1;
  };

  write("Evidencias de la implementación de las acciones", true);
  row += 1;
  for (const photo of photos) {
    write(`Acción ${photo.action}. ${photo.fileName}`, true);
    if (!photo.image) {
      write("No se pudo cargar la foto.");
    } else {
      const { dataUrl, width, height } = photo.image;
      const scale = Math.min(1, ANNEX_PHOTO_PX / Math.max(width, height));
      const ext = { width: Math.round(width * scale), height: Math.round(height * scale) };
      ws.addImage(wb.addImage({ base64: dataUrl, extension: "jpeg" }), { tl: { col: 0, row: row - 1 }, ext });
      row += Math.ceil(ext.height / ROW_PX);
    }
    row += 1;
  }
  videos.forEach((line) => write(line));
}

/**
 * Exporta una ficha HCA (Hecho, Causa y Acción) en el formato oficial
 * de la plantilla Excel PF-FOR-109 con auto-ajuste de altura en HECHO
 * y demás secciones para evitar que el texto se recorte.
 */
export async function exportHcaToExcel(
  sheet: CorrectiveActionSheet,
  planItemsParam?: ActionPlanItem[],
): Promise<void> {
  let planItems = planItemsParam;
  let fullSheet = sheet;

  // Si no llegaron las acciones o causas completas, releer el detalle completo del servidor
  if (!planItems || planItems.length === 0 || !sheet.causes || !sheet.participants) {
    try {
      const detail = await qualityApi.sheets.get(sheet.id);
      if (detail?.sheet) fullSheet = detail.sheet;
      if (detail?.planItems) planItems = detail.planItems;
    } catch (err) {
      console.warn("No se pudo cargar detalle completo de la HCA para exportación, usando datos disponibles:", err);
    }
  }
  const items = planItems ?? [];

  const ExcelJSModule = await import("exceljs");
  const ExcelJS = ExcelJSModule.default || ExcelJSModule;
  const wb = new ExcelJS.Workbook();

  const res = await fetch("/templates/PF-FOR-109.xlsx");
  if (!res.ok) throw new Error("No se pudo cargar la plantilla PF-FOR-109.xlsx");
  const arrayBuffer = await res.arrayBuffer();
  await wb.xlsx.load(arrayBuffer);

  const ws = wb.getWorksheet("HCA") || wb.worksheets[0];
  if (!ws) throw new Error("Hoja HCA no encontrada en la plantilla PF-FOR-109");

  // Quitar vista de salto de página y dejar vista normal
  ws.views = [{ state: "normal", showGridLines: true, zoomScale: 100, zoomScaleNormal: 100 }];

  // 1. Cabecera (D2:H4) con mayor notoriedad (en negrita)
  const headerFontBold = { name: "Trebuchet MS", size: 10, bold: true };
  ["D2", "F2", "G2", "H2", "D3", "F3", "G3", "H3", "D4", "F4", "G4", "H4"].forEach((coord) => {
    ws.getCell(coord).font = headerFontBold;
  });

  ws.getCell("F2").value = fullSheet.number || "";
  ws.getCell("H2").value = hcaProductLabel(fullSheet) || "";

  ws.getCell("F3").value = fullSheet.detectedAt ? formatDay(fullSheet.detectedAt.slice(0, 10)) : "";
  ws.getCell("H3").value = fullSheet.plantName || "";

  ws.getCell("F4").value = fullSheet.createdByName || "";
  ws.getCell("H4").value = fullSheet.responsibleName || "";

  // 2. HECHO (A6:A10, contenido en B6:H10)
  const hechoParts = [fullSheet.description?.trim() || ""];
  if (fullSheet.immediateAction?.trim()) {
    hechoParts.push(`Acción inmediata: ${fullSheet.immediateAction.trim()}`);
  }
  if (fullSheet.clientName) {
    let clientLine = `Cliente: ${fullSheet.clientName}`;
    if (fullSheet.ticketNumber) {
      clientLine += ` · ${caseReferenceColumnLabel(fullSheet.ticketNumber)}: ${fullSheet.ticketNumber}`;
    }
    hechoParts.push(clientLine);
  }
  const hechoText = hechoParts.join("\n\n");
  ws.getCell("B6").value = hechoText;
  ws.getCell("B6").alignment = { wrapText: true, vertical: "top" };

  // Cálculo dinámico de altura para HECHO: evitar recorte de texto
  const hechoLines = hechoText.split("\n");
  let estimatedHechoLines = 0;
  for (const line of hechoLines) {
    if (!line.trim()) {
      estimatedHechoLines += 1;
    } else {
      estimatedHechoLines += Math.max(1, Math.ceil(line.length / 95));
    }
  }
  const neededHechoHeight = Math.max(75, estimatedHechoLines * 18 + 14);
  const baseRows6to9Height =
    (ws.getRow(6).height || 15.75) +
    (ws.getRow(7).height || 12.75) +
    (ws.getRow(8).height || 15) +
    (ws.getRow(9).height || 13.5);
  ws.getRow(10).height = Math.max(14.25, neededHechoHeight - baseRows6to9Height);

  // 3. CAUSAS (A12:A18, renglones B13 a B18)
  const causes = [...(fullSheet.causes ?? [])].sort((a, b) => a.position - b.position);
  causes.forEach((cause, idx) => {
    const r = 13 + idx;
    if (r <= 18) {
      ws.getCell(`B${r}`).value = `${idx + 1}. ${cause.description}`;
      ws.getCell(`B${r}`).alignment = { wrapText: true, vertical: "middle" };
    }
  });

  // 4. PLAN DE ACCIÓN (A20:A33)
  if (items.length === 1) {
    ws.getCell("B21").value = items[0].description;
    ws.getCell("F21").value = items[0].responsibleName || "";
    ws.getCell("H21").value = items[0].dueDate ? formatDay(items[0].dueDate) : "";
  } else if (items.length === 2) {
    ws.getCell("B21").value = items[0].description;
    ws.getCell("F21").value = items[0].responsibleName || "";
    ws.getCell("H21").value = items[0].dueDate ? formatDay(items[0].dueDate) : "";

    ws.getCell("B24").value = items[1].description;
    ws.getCell("F24").value = items[1].responsibleName || "";
    ws.getCell("H24").value = items[1].dueDate ? formatDay(items[1].dueDate) : "";
  } else if (items.length > 2) {
    ws.getCell("B21").value = items[0].description;
    ws.getCell("F21").value = items[0].responsibleName || "";
    ws.getCell("H21").value = items[0].dueDate ? formatDay(items[0].dueDate) : "";

    const rest = items.slice(1);
    ws.getCell("B24").value = rest.map((item, i) => `${i + 2}. ${item.description}`).join("\n");
    ws.getCell("F24").value = rest.map((item) => item.responsibleName || "").join("\n");
    ws.getCell("H24").value = rest.map((item) => (item.dueDate ? formatDay(item.dueDate) : "")).join("\n");
  }
  ws.getCell("B21").alignment = { wrapText: true, vertical: "top" };
  ws.getCell("F21").alignment = { wrapText: true, vertical: "top" };
  ws.getCell("H21").alignment = { wrapText: true, vertical: "top", horizontal: "center" };
  ws.getCell("B24").alignment = { wrapText: true, vertical: "top" };
  ws.getCell("F24").alignment = { wrapText: true, vertical: "top" };
  ws.getCell("H24").alignment = { wrapText: true, vertical: "top", horizontal: "center" };

  // Altura dinámica para acciones si el contenido es largo
  if (items[0]?.description) {
    const actLines = items[0].description.split("\n");
    let estAct1 = 0;
    for (const l of actLines) estAct1 += Math.max(1, Math.ceil(l.length / 45));
    if (estAct1 > 3) {
      ws.getRow(23).height = Math.max(35.25, estAct1 * 16 - 25.5);
    }
  }
  const act2Desc = typeof ws.getCell("B24").value === "string" ? (ws.getCell("B24").value as string) : "";
  if (act2Desc) {
    const actLines = act2Desc.split("\n");
    let estAct2 = 0;
    for (const l of actLines) estAct2 += Math.max(1, Math.ceil(l.length / 45));
    if (estAct2 > 3) {
      ws.getRow(27).height = Math.max(12.75, estAct2 * 16 - 38.25);
    }
  }

  // Evidencias (B31:E33, F31:F33, G31:G33, H31:H33)
  const evidences = items.filter((i) => i.evidenceNotes || (i.attachments && i.attachments.length > 0));
  const evidenceCells = ["B31", "F31", "G31", "H31"];
  evidences.slice(0, 4).forEach((ev, idx) => {
    const cellCoord = evidenceCells[idx];
    const others = ev.attachments.filter((a) => !isEvidencePhoto(a) && !isEvidenceVideo(a));
    const lines = [
      ev.description,
      ev.evidenceNotes || "",
      others.length > 0 ? `Adjuntos: ${others.map((a) => a.fileName).join(", ")}` : "",
      others.length < ev.attachments.length ? "Ver la hoja «Evidencias»." : "",
    ].filter(Boolean);
    ws.getCell(cellCoord).value = lines.join("\n");
    ws.getCell(cellCoord).alignment = { wrapText: true, vertical: "top" };
  });

  // 5. PARTICIPANTES (A35:A39, renglones 36 a 39) - mayor tamaño y notoriedad
  ws.getRow(35).height = 18;
  const participantHeaderFont = { name: "Trebuchet MS", size: 11, bold: true };
  ws.getCell("A35").font = participantHeaderFont;
  ws.getCell("B35").font = participantHeaderFont;
  ws.getCell("F35").font = participantHeaderFont;

  const participantFont = { name: "Trebuchet MS", size: 10 };
  const participants = fullSheet.participants ?? [];
  // La plantilla trae cuatro renglones: del cuarto en adelante comparten el último.
  const participantRows = participants.length > 4 ? [0, 1, 2].map((i) => [participants[i]]).concat([participants.slice(3)]) : participants.map((p) => [p]);
  participantRows.forEach((group, idx) => {
    const r = 36 + idx;
    ws.getRow(r).height = Math.max(22, group.length * 15);
    ws.getCell(`B${r}`).value = group.map((p) => p.name).join("\n");
    ws.getCell(`B${r}`).font = participantFont;
    ws.getCell(`F${r}`).value = group
      .map((p) => (p.acknowledgedAt ? `Confirmó en el sistema el ${formatDay(p.acknowledgedAt.slice(0, 10))}` : ""))
      .join("\n");
    ws.getCell(`F${r}`).font = participantFont;
    ws.getCell(`B${r}`).alignment = { wrapText: true, vertical: "middle" };
    ws.getCell(`F${r}`).alignment = { wrapText: true, vertical: "middle" };
  });

  // 6. COMENTARIOS (A40:A42, celda B40:H42) - mayor tamaño y altura
  ws.getRow(40).height = 18;
  ws.getRow(41).height = 32;
  const commentHeaderFont = { name: "Trebuchet MS", size: 11, bold: true };
  ws.getCell("A40").font = commentHeaderFont;

  const commentFont = { name: "Trebuchet MS", size: 10.5 };
  if (fullSheet.comments?.trim()) {
    ws.getCell("B40").value = fullSheet.comments.trim();
    ws.getCell("B40").font = commentFont;
    ws.getCell("B40").alignment = { wrapText: true, vertical: "top" };

    const commentLines = fullSheet.comments.trim().split("\n");
    let estCommentLines = 0;
    for (const line of commentLines) {
      if (!line.trim()) estCommentLines += 1;
      else estCommentLines += Math.max(1, Math.ceil(line.length / 95));
    }
    const neededCommentHeight = Math.max(92, estCommentLines * 18 + 14);
    const rows40to41 = 18 + 32;
    ws.getRow(42).height = Math.max(42, neededCommentHeight - rows40to41);
  } else {
    ws.getCell("B40").value = "";
    ws.getCell("B40").font = commentFont;
    ws.getCell("B40").alignment = { wrapText: true, vertical: "top" };
    ws.getRow(42).height = 42;
  }

  // 7. Control documental en pie de página
  if (ws.headerFooter) {
    const emitter = fullSheet.createdByName || fullSheet.responsibleName || "";
    const font = '&"Trebuchet MS,Regular"';
    ws.headerFooter.oddFooter = `&L${font}Revisión: 00\nSustituye a: N/A&C${font}Última revisión: N/A\nEmitido por: ${emitter}&R${font}Fecha emisión: 17 .04.2015\nPF-FOR-109`;
  }

  await addEvidenceSheet(wb, items);
  applyDocumentFont(wb);

  await downloadWorkbook(wb, `PF-FOR-109_${fullSheet.number}.xlsx`);
}
