import { z } from "zod";

const quantity = z
  .string()
  .trim()
  .refine(
    (value) => value !== "" && !Number.isNaN(Number(value)) && Number(value) >= 1 && Number.isInteger(Number(value)),
    "Indica un número entero mayor a 0",
  );

// Espejo de DiscrepancyRules.ValidateLines (docs/plan/06, sección 13).
const lineSchema = z
  .object({
    /** Id de la línea ya guardada; el servidor empareja por él al editar. */
    serverId: z.number().optional(),
    productId: z.string().min(1, "Elige el producto"),
    invoiceRef: z.string().trim().min(1, "Indica la factura").max(40, "Máximo 40 caracteres"),
    claimRef: z.string().trim().max(20, "Máximo 20 caracteres"),
    clientId: z.string(),
    discrepancyType: z.enum(["faltante", "sobrante"]),
    quantity: quantity,
    qualifies: z.enum(["", "si", "no"]),
    creditNoteNumber: z.string().trim().max(20, "Máximo 20 caracteres"),
    dispatcherMode: z.enum(["sistema", "manual"]),
    dispatcherStaffId: z.string().optional(),
    dispatcherName: z.string().trim().max(160, "Máximo 160 caracteres"),
    supervisorMode: z.enum(["sistema", "manual"]),
    supervisorStaffId: z.string().optional(),
    supervisorName: z.string().trim().max(160, "Máximo 160 caracteres"),
  })
  .superRefine((line, ctx) => {
    if (line.creditNoteNumber !== "" && line.qualifies !== "si") {
      ctx.addIssue({ code: "custom", path: ["creditNoteNumber"], message: "Solo en una línea apta para nota de crédito" });
    }
    const dispatcherTooShort = !line.dispatcherName || line.dispatcherName.trim().length < 3;
    if (line.dispatcherMode === "sistema" && (!line.dispatcherStaffId || dispatcherTooShort)) {
      ctx.addIssue({ code: "custom", path: ["dispatcherName"], message: "Selecciona el despachador del sistema" });
    }
    if (line.dispatcherMode === "manual" && dispatcherTooShort) {
      ctx.addIssue({ code: "custom", path: ["dispatcherName"], message: "Escribe el despachador: al menos 3 caracteres" });
    }
  });

export const discrepancyFormSchema = z.object({
  ticketId: z.string().min(1, "Elige el ticket"),
  note: z.string().trim().max(4000, "Máximo 4000 caracteres"),
  lines: z.array(lineSchema).min(1, "Agrega al menos una línea"),
});

export type DiscrepancyFormValues = z.infer<typeof discrepancyFormSchema>;
export type DiscrepancyLineValues = DiscrepancyFormValues["lines"][number];

/** Línea en blanco; el cliente y el # Reclamo se heredan del ticket. */
export const emptyLine = (defaultClientId = "", defaultClaimRef = ""): DiscrepancyLineValues => ({
  productId: "",
  invoiceRef: "",
  claimRef: defaultClaimRef,
  clientId: defaultClientId,
  discrepancyType: "faltante",
  quantity: "",
  qualifies: "",
  creditNoteNumber: "",
  dispatcherMode: "sistema",
  dispatcherStaffId: "",
  dispatcherName: "",
  supervisorMode: "sistema",
  supervisorStaffId: "",
  supervisorName: "",
});

export const DISCREPANCY_TYPE_OPTIONS = [
  { value: "faltante", label: "Faltante" },
  { value: "sobrante", label: "Sobrante" },
];

export const QUALIFIES_OPTIONS = [
  { value: "", label: "Sin decidir" },
  { value: "si", label: "Sí" },
  { value: "no", label: "No" },
];
