import { z } from "zod";
import { today } from "../../../lib/quality.ts";

const PHONE_CHARS_REGEX = /^[0-9+\s\-().extx]+$/i;

const optionalPhone = z
  .string()
  .trim()
  .max(30, "Máximo 30 caracteres")
  .refine((val) => {
    if (!val) return true;
    if (!PHONE_CHARS_REGEX.test(val)) return false;
    const digits = val.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15;
  }, "Teléfono inválido (mín. 10 dígitos)");

/** Número opcional: vacío vale, pero lo escrito tiene que ser un número de cero en adelante. */
const quantity = (decimals: number, what: string) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || (!Number.isNaN(Number(value)) && Number(value) >= 0), `${what}: número de cero en adelante`)
    .refine(
      (value) => value === "" || Number((Number(value) * 10 ** decimals).toFixed(6)) % 1 === 0,
      `${what}: hasta ${decimals} decimales`,
    );

// Espejo de ClaimRules.Validate en el servidor (docs/plan/03, sección 13).
export const claimFormSchema = z
  .object({
    claimDate: z
      .string()
      .min(1, "Indica la fecha de la reclamación")
      .refine((value) => value <= today(), "La fecha no puede ser posterior a hoy"),
    country: z.string().trim().max(80, "Máximo 80 caracteres"),
    contactName: z.string().trim().max(120, "Máximo 120 caracteres"),
    contactPhone: optionalPhone,
    topicId: z.string().min(1, "Elige el motivo del reclamo"),
    reasonOther: z.string().trim().max(200, "Máximo 200 caracteres"),
    affectedAreas: z.array(z.string()).min(1, "Marca al menos un área afectada"),
    plantIds: z.array(z.string()).min(1, "Marca al menos una planta involucrada"),
    productionLot: z.string().trim().max(80, "Máximo 80 caracteres"),
    invoiceRef: z.string().trim().max(40, "Máximo 40 caracteres"),
    poNumber: z.string().trim().max(40, "Máximo 40 caracteres"),
    unitsToReturn: quantity(2, "Unidades a retornar"),
    defectFoundDuring: z.string(),
    currency: z.string(),
    description: z
      .string()
      .trim()
      .min(20, "Describe la reclamación: al menos 20 caracteres")
      .max(4000, "Máximo 4000 caracteres"),
    comments: z.string().trim().max(4000, "Máximo 4000 caracteres"),
    receivedAt: z.string(),
    firstCustomerContactAt: z.string(),
    lines: z
      .array(
        z.object({
          productId: z.string().min(1, "Elige el producto"),
          unitsPurchased: quantity(2, "Compradas"),
          defectiveQuantity: quantity(2, "Defectuosas"),
          invoicedQuantity: quantity(2, "Facturados"),
          receivedQuantity: quantity(2, "Recibidos"),
          unitPrice: quantity(4, "Precio"),
        }),
      )
      .min(1, "Agrega al menos un producto reclamado"),
    qualityIntent: z.enum(["", "fill", "waive"]),
    firstResponseCorrection: z.string().trim().max(4000, "Máximo 4000 caracteres"),
    requiresCorrectiveAction: z.string(),
    rootCauseAnalysis: z.string().trim().max(4000, "Máximo 4000 caracteres"),
    correctiveActions: z.string().trim().max(4000, "Máximo 4000 caracteres"),
    customerSatisfied: z.string(),
    treatmentObservations: z.string().trim().max(4000, "Máximo 4000 caracteres"),
  })
  .superRefine((values, ctx) => {
    if (values.firstCustomerContactAt !== "" && values.firstCustomerContactAt < values.claimDate) {
      ctx.addIssue({
        code: "custom",
        path: ["firstCustomerContactAt"],
        message: "El primer contacto no puede ser anterior a la reclamación",
      });
    }
    const seen = new Set<string>();
    values.lines.forEach((line, index) => {
      if (line.productId !== "" && !seen.add(line.productId)) {
        ctx.addIssue({ code: "custom", path: ["lines", index, "productId"], message: "Este producto ya está en otra línea" });
      }
    });
    if (values.lines.some((line) => line.unitPrice !== "") && values.currency === "") {
      ctx.addIssue({ code: "custom", path: ["currency"], message: "Indica la moneda: alguna línea lleva precio" });
    }
  });

export type ClaimFormValues = z.infer<typeof claimFormSchema>;
export type ClaimLineValues = ClaimFormValues["lines"][number];
export type QualityIntent = ClaimFormValues["qualityIntent"];

export const emptyClaimLine = (): ClaimLineValues => ({
  productId: "",
  unitsPurchased: "",
  defectiveQuantity: "",
  invoicedQuantity: "",
  receivedQuantity: "",
  unitPrice: "",
});
