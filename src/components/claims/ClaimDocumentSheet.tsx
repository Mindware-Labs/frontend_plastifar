import { useMemo } from "react";
import { Logo } from "../Logo";
import { PrintCell, PrintSheet } from "../print/PrintSheet";
import { padRows } from "../print/rows";
import { useActiveTicketTopicsCatalog } from "../../lib/catalogQueries";
import { exportClaimToExcel } from "../../lib/claimExcelExport";
import { CLAIM_FORM_CONTROL, yesNo } from "../../lib/claims";
import { formatDay } from "../../lib/dates";
import { formatAmount, formatPrice, formatQuantity } from "../../lib/numbers";
import {
  CLAIM_AREAS,
  CLAIM_LEGACY_SALES_AREA,
  CLAIM_DEFECT_MOMENTS,
  topicRequiresOther,
  type CustomerClaim,
} from "../../types/claims";

/** Casilla dibujada, como en la plantilla: ☒ marcada, ☐ vacía. */
function Box({ checked, label }: { checked: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span
        aria-hidden
        className={`inline-block h-3 w-3 border border-black align-middle ${checked ? "bg-black" : "bg-white"}`}
      />
      <span className="sr-only">{checked ? "Marcado:" : "Sin marcar:"}</span>
      {label}
    </span>
  );
}

export interface ClaimDocumentSheetProps {
  claim: CustomerClaim;
  onBack?: () => void;
  backLabel?: string;
  /** Sustituye el código del ticket en cabecera e impresión (p. ej. TAR-… desde una tarea). */
  contextCodeOverride?: string;
}

export function ClaimDocumentSheet({
  claim,
  onBack,
  backLabel = "Volver",
  contextCodeOverride,
}: ClaimDocumentSheetProps) {
  const caseCode = contextCodeOverride?.trim() || claim.ticketNumber || String(claim.id);
  const topicsQuery = useActiveTicketTopicsCatalog();
  const topics = topicsQuery.data;
  const topicsFailed = topicsQuery.isError;

  // Mientras carga, ninguna; si falla, solo el motivo de la reclamación.
  const topicNames = useMemo(() => {
    if (!topics) return topicsFailed ? [claim.reason] : [];
    const names = topics.map((t) => t.name);
    if (!names.some((name) => name === claim.reason)) names.unshift(claim.reason);
    return names;
  }, [topics, topicsFailed, claim.reason]);

  const lines = padRows(claim.lines ?? [], 3);
  const affectedAreas = claim.affectedAreas ?? [];
  const plants = claim.plants ?? [];
  const money = (value: number) => (claim.currency ? formatAmount(value, claim.currency) : formatQuantity(value));
  const sectionTitle = "bg-brand-red px-1.5 py-0.5 text-[11px] font-bold text-white";

  return (
    <PrintSheet
      orientation="portrait"
      title={`${CLAIM_FORM_CONTROL.code} · ${caseCode}`}
      backLabel={backLabel}
      onBack={onBack}
      filename={`${CLAIM_FORM_CONTROL.code}_${caseCode}.pdf`}
      onExportExcel={() => exportClaimToExcel(claim)}
    >
      {/** Cabecera: A1:I1 y F3:F4 */}
      <header className="avoid-break mb-2 grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b-2 border-brand-red pb-2 @max-2xl:grid-cols-[1fr_auto] @max-2xl:gap-x-3 @max-2xl:gap-y-2">
        <Logo height={28} />
        <div className="text-center @max-2xl:order-3 @max-2xl:col-span-2">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-zinc-600">
            Plastifar · Sistema de gestión de calidad
          </p>
          <h1 className="text-[16px] font-bold uppercase text-brand-red">{CLAIM_FORM_CONTROL.title}</h1>
        </div>
        <div className="text-right text-[10px] @max-2xl:order-2">
          <p>
            <span className="font-semibold">Fecha de la Reclamación:</span> {formatDay(claim.claimDate)}
          </p>
          <p>
            <span className="font-semibold">Código:</span> <span className="font-mono">{caseCode}</span>
          </p>
        </div>
      </header>

      {/** I. Información General: A5, A6:I7 */}
      <section className="avoid-break mb-2">
        <h2 className={sectionTitle}>I. Información General</h2>
        <div className="grid grid-cols-3 @max-2xl:grid-cols-1">
          <PrintCell label="Empresa:">{claim.clientName}</PrintCell>
          <PrintCell label="Contacto:">{claim.contactName ?? ""}</PrintCell>
          <PrintCell label="País:">{claim.country ?? ""}</PrintCell>
          <PrintCell label="Teléfonos:" className="col-span-3 @max-2xl:col-span-1">
            {[claim.contactPhone, claim.clientPhone].filter(Boolean).join(" · ")}
          </PrintCell>
        </div>
      </section>

      {/** II. Información General sobre la Reclamación: A9, A10:H38 */}
      <section className="avoid-break mb-2">
        <h2 className={sectionTitle}>II. Información General sobre la Reclamación:</h2>
        <div className="grid grid-cols-2 border border-black @max-2xl:grid-cols-1">
          <div className="border-r border-black p-1.5 @max-2xl:border-r-0 @max-2xl:border-b">
            <p className="font-semibold">Planta Involucrada:</p>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
              {plants.map((plant) => (
                <Box key={plant.id} checked label={plant.name} />
              ))}
            </div>
          </div>
          <div className="p-1.5">
            <p className="font-semibold">Motivo del Reclamo:</p>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
              {topicNames.map((name) => (
                <Box key={name} checked={claim.reason === name} label={name} />
              ))}
            </div>
            {topicRequiresOther(claim.reason) && (
              <p className="mt-1">
                <span className="font-semibold">Otros (especifique):</span> {claim.reasonOther}
              </p>
            )}
          </div>
          <div className="col-span-2 border-t border-black p-1.5 @max-2xl:col-span-1">
            <span className="font-semibold">Área Afectada: </span>
            <span className="ml-2 inline-flex flex-wrap gap-x-4 gap-y-1">
              {(affectedAreas.includes(CLAIM_LEGACY_SALES_AREA) ? [...CLAIM_AREAS, CLAIM_LEGACY_SALES_AREA] as const : CLAIM_AREAS).map((area) => (
                <Box key={area} checked={affectedAreas.includes(area)} label={area} />
              ))}
            </span>
          </div>
        </div>

        <div className="mt-1 grid grid-cols-3 @max-2xl:grid-cols-1">
          <PrintCell label="Fecha de Producción (# Lote):">{claim.productionLot ?? ""}</PrintCell>
          <PrintCell label="Factura:">{claim.invoiceRef ?? ""}</PrintCell>
          <PrintCell label="Número de PO:">{claim.poNumber ?? ""}</PrintCell>
        </div>

        <div className="mt-1 @max-2xl:overflow-x-auto">
        <table className="w-full border-collapse @max-2xl:min-w-[520px]">
          <thead>
            <tr className="bg-zinc-100">
              <th className="border border-black px-1 py-0.5 text-left">Producto/s</th>
              <th className="border border-black px-1 py-0.5 text-left">Código/s</th>
              <th className="border border-black px-1 py-0.5 text-right">Cantidad de Unidades Compradas</th>
              <th className="border border-black px-1 py-0.5 text-right">Cantidad defectuosa</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr key={line?.id ?? `vacia-${index}`}>
                <td className="border border-black px-1 py-0.5">{line?.productName ?? " "}</td>
                <td className="border border-black px-1 py-0.5 font-mono">{line?.productCode ?? ""}</td>
                <td className="border border-black px-1 py-0.5 text-right tabular-nums">
                  {line ? formatQuantity(line.unitsPurchased) : ""}
                </td>
                <td className="border border-black px-1 py-0.5 text-right tabular-nums">
                  {line ? formatQuantity(line.defectiveQuantity) : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        <div className="mt-1 grid grid-cols-2 @max-2xl:grid-cols-1">
          <PrintCell label="Cantidad de Unidades a Retornar:">{formatQuantity(claim.unitsToReturn)}</PrintCell>
          <div className="border border-black px-1.5 py-1">
            <span className="font-semibold">Defecto Identificado Durante: </span>
            <span className="ml-2 inline-flex flex-wrap gap-x-4 gap-y-1">
              {CLAIM_DEFECT_MOMENTS.map((moment) => (
                <Box key={moment} checked={claim.defectFoundDuring === moment} label={`${moment}:`} />
              ))}
            </span>
          </div>
        </div>

        {/** A34:H37: Facturados / Recibidos / Dif / Precio / Total */}
        <div className="mt-1 @max-2xl:overflow-x-auto">
        <table className="w-full border-collapse @max-2xl:min-w-[520px]">
          <thead>
            <tr className="bg-zinc-100">
              <th className="border border-black px-1 py-0.5 text-left">Producto</th>
              <th className="border border-black px-1 py-0.5 text-right">Facturados</th>
              <th className="border border-black px-1 py-0.5 text-right">Recibidos</th>
              <th className="border border-black px-1 py-0.5 text-right">Dif</th>
              <th className="border border-black px-1 py-0.5 text-right">Precio</th>
              <th className="border border-black px-1 py-0.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr key={line?.id ?? `vacia-${index}`}>
                <td className="border border-black px-1 py-0.5">{line?.productCode ?? " "}</td>
                <td className="border border-black px-1 py-0.5 text-right tabular-nums">
                  {line ? formatQuantity(line.invoicedQuantity) : ""}
                </td>
                <td className="border border-black px-1 py-0.5 text-right tabular-nums">
                  {line ? formatQuantity(line.receivedQuantity) : ""}
                </td>
                <td className="border border-black px-1 py-0.5 text-right tabular-nums">
                  {line ? formatQuantity(line.difference) : ""}
                </td>
                <td className="border border-black px-1 py-0.5 text-right tabular-nums">
                  {line ? formatPrice(line.unitPrice) : ""}
                </td>
                <td className="border border-black px-1 py-0.5 text-right tabular-nums">
                  {line ? money(line.lineTotal) : ""}
                </td>
              </tr>
            ))}
            <tr>
              <td colSpan={5} className="border border-black px-1 py-0.5 text-right font-semibold">
                Total de la reclamacion:
              </td>
              <td className="border border-black px-1 py-0.5 text-right font-bold tabular-nums">
                {money(claim.totalAmount)}
              </td>
            </tr>
          </tbody>
        </table>
        </div>
      </section>

      {/** III. Descripción: A39, filas 40-43, A45 */}
      <section className="avoid-break mb-2">
        <h2 className={sectionTitle}>III. Descripción de la Reclamación</h2>
        <div className="min-h-[72px] whitespace-pre-line border border-black px-1.5 py-1">{claim.description}</div>
        <div className="border border-t-0 border-black px-1.5 py-1">
          <span className="font-semibold">Comentarios: </span>
          <span className="whitespace-pre-line">{claim.comments ?? ""}</span>
        </div>
        <div className="mt-1 grid grid-cols-3 @max-2xl:grid-cols-1">
          <PrintCell label="Nombre de quién recibe esta Reclamación:">{claim.receivedByName}</PrintCell>
          <PrintCell label="Fecha:">{formatDay(claim.receivedAt)}</PrintCell>
          <PrintCell label="Firma:" />
        </div>
      </section>

      {/** IV. Tratamiento: A51:A62 */}
      <section className="avoid-break mb-2">
        <h2 className={sectionTitle}>
          IV. Tratamiento de la Reclamación{" "}
          <span className="font-normal italic">· Para uso exclusivo del Depto. de Calidad</span>
        </h2>
        <div className="border border-black">
          <div className="border-b border-black px-1.5 py-1">
            <span className="font-semibold">Fecha de primer contacto con el cliente: </span>
            {claim.firstCustomerContactAt ? formatDay(claim.firstCustomerContactAt) : ""}
          </div>
          <div className="min-h-[40px] border-b border-black px-1.5 py-1">
            <span className="font-semibold">Primera respuesta como corrección: </span>
            <span className="whitespace-pre-line">{claim.firstResponseCorrection ?? ""}</span>
          </div>
          <div className="border-b border-black px-1.5 py-1">
            <span className="font-semibold">Se requiere acción correctiva: </span>
            <span className="ml-2 inline-flex flex-wrap gap-x-4 gap-y-1">
              <Box checked={claim.requiresCorrectiveAction === true} label="Si" />
              <Box checked={claim.requiresCorrectiveAction === false} label="No" />
            </span>
            {claim.hcaNumber && <span className="ml-4 font-mono">HCA {claim.hcaNumber}</span>}
          </div>
          <div className="min-h-[40px] border-b border-black px-1.5 py-1">
            <span className="font-semibold">Resultados del análisis Causa Raíz de la reclamación: </span>
            <span className="whitespace-pre-line">{claim.rootCauseAnalysis ?? ""}</span>
          </div>
          <div className="min-h-[40px] border-b border-black px-1.5 py-1">
            <span className="font-semibold">Descripción de las acciones correctivas y/o preventivas tomadas: </span>
            <span className="whitespace-pre-line">{claim.correctiveActions ?? ""}</span>
          </div>
          <div className="grid grid-cols-3 border-b border-black @max-2xl:grid-cols-1">
            <div className="border-r border-black px-1.5 py-1 @max-2xl:border-r-0 @max-2xl:border-b">
              <span className="font-semibold">Fecha de cierre de la reclamación: </span>
              {claim.closedAt ? formatDay(claim.closedAt.slice(0, 10)) : ""}
            </div>
            <div className="border-r border-black px-1.5 py-1 @max-2xl:border-r-0 @max-2xl:border-b">
              <span className="font-semibold">Tiempo de respuesta a la queja/reclamación: </span>
              {claim.responseDays !== null ? `${claim.responseDays} días` : ""}
            </div>
            <div className="px-1.5 py-1">
              <span className="font-semibold">¿Cliente Satisfecho? </span>
              <span className="ml-1 inline-flex gap-3">
                <Box checked={claim.customerSatisfied === true} label="Si" />
                <Box checked={claim.customerSatisfied === false} label="No" />
              </span>
              <span className="sr-only">{yesNo(claim.customerSatisfied)}</span>
            </div>
          </div>
          <div className="min-h-[32px] border-b border-black px-1.5 py-1">
            <span className="font-semibold">Observaciones: </span>
            <span className="whitespace-pre-line">{claim.observations ?? ""}</span>
          </div>
          <div className="px-1.5 py-1">
            <span className="font-semibold">Nombre y firma del responsable del cierre: </span>
            {claim.closedByName ?? ""}
          </div>
        </div>
      </section>

      {/** Pie: control documental */}
      <footer className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-t border-black pt-1 text-[9px]">
        <span className="font-semibold">{CLAIM_FORM_CONTROL.code}</span>
        <span>Revisión No.: {CLAIM_FORM_CONTROL.revision}</span>
        <span>Sustituye a: {CLAIM_FORM_CONTROL.replaces}</span>
        <span>Ultima Revisión: {CLAIM_FORM_CONTROL.lastRevision}</span>
        <span>Fecha de Creación: {CLAIM_FORM_CONTROL.createdOn}</span>
        <span>Emitido por: {claim.receivedByName}</span>
      </footer>
    </PrintSheet>
  );
}
