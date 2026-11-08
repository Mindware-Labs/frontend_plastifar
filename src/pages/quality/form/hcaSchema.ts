import { z } from "zod";

export const MAX_CAUSES = 20;
export const MAX_PLAN_ROWS = 20;
export const MAX_PARTICIPANTS = 2;

const planRowSchema = z
  .object({
    serverId: z.number().optional(),
    description: z.string().trim().max(500, "Máximo 500 caracteres"),
    responsibleMode: z.enum(["sistema", "manual"]),
    responsibleStaffId: z.string(),
    responsibleManualName: z.string().trim().max(160, "Máximo 160 caracteres"),
    dueDate: z.string(),
    evidenceNotes: z.string().trim().max(2000, "Máximo 2000 caracteres"),
  })
  .superRefine((row, ctx) => {
    // Una fila en blanco se ignora; en cuanto se toca, se exige completa.
    const started =
      row.description.trim() !== "" ||
      row.responsibleStaffId !== "" ||
      row.responsibleManualName.trim() !== "" ||
      row.dueDate !== "" ||
      row.evidenceNotes.trim() !== "";
    if (!started) return;
    if (row.description.trim().length < 10) {
      ctx.addIssue({ code: "custom", path: ["description"], message: "Describe la acción: al menos 10 caracteres" });
    }
    if (row.responsibleMode === "sistema") {
      if (row.responsibleStaffId === "") {
        ctx.addIssue({ code: "custom", path: ["responsibleStaffId"], message: "Elige quién responde" });
      }
    } else if (row.responsibleManualName.trim().length < 3) {
      ctx.addIssue({
        code: "custom",
        path: ["responsibleManualName"],
        message: "Escribe el nombre: al menos 3 caracteres",
      });
    }
    if (row.dueDate === "") ctx.addIssue({ code: "custom", path: ["dueDate"], message: "Indica cuándo" });
  });

const participantRowSchema = z
  .object({
    serverId: z.number().optional(),
    kind: z.enum(["personal", "manual"]),
    staffId: z.string(),
    name: z.string().trim().max(160, "Máximo 160 caracteres"),
  })
  .superRefine((row, ctx) => {
    const started = row.serverId !== undefined || row.staffId !== "" || row.name.trim().length >= 3;
    if (!started) return;
    if (row.kind === "personal" && row.staffId === "") {
      ctx.addIssue({ code: "custom", path: ["staffId"], message: "Elige a la persona" });
    }
    if (row.kind === "manual" && row.name.trim().length < 3) {
      ctx.addIssue({ code: "custom", path: ["name"], message: "Escribe el nombre: al menos 3 caracteres" });
    }
  });

export const hcaFormSchema = z
  .object({
    clientId: z.string(),
    productLineId: z.string(),
    productId: z.string(),
    plantId: z.string(),
    detectedAt: z.string().min(1, "Indica la fecha"),
    dueDate: z.string(),
    responsibleMode: z.enum(["sistema", "manual"]),
    responsibleStaffId: z.string(),
    responsibleManualName: z.string().trim().max(160, "Máximo 160 caracteres"),
    description: z
      .string()
      .trim()
      .min(20, "Describe el hecho: al menos 20 caracteres")
      .max(2000, "Máximo 2000 caracteres"),
    immediateAction: z.string().trim().max(2000, "Máximo 2000 caracteres"),
    causes: z
      .array(
        z.object({
          text: z
            .string()
            .trim()
            .refine((value) => value === "" || value.length >= 10, "Al menos 10 caracteres por causa")
            .refine((value) => value.length <= 1000, "Máximo 1000 caracteres"),
        }),
      )
      .max(MAX_CAUSES, "Una hoja admite hasta 20 causas"),
    planItems: z.array(planRowSchema).max(MAX_PLAN_ROWS),
    participants: z.array(participantRowSchema).max(MAX_PARTICIPANTS),
    comments: z.string().trim().max(4000, "Máximo 4000 caracteres"),
  })
  .superRefine((values, ctx) => {
    if (values.responsibleMode === "sistema") {
      if (values.responsibleStaffId === "") {
        ctx.addIssue({ code: "custom", path: ["responsibleStaffId"], message: "Elige el responsable del sistema" });
      }
    } else if (values.responsibleManualName.length < 3) {
      ctx.addIssue({
        code: "custom",
        path: ["responsibleManualName"],
        message: "Escribe el nombre: al menos 3 caracteres",
      });
    }
  });

export type HcaFormValues = z.infer<typeof hcaFormSchema>;
export type HcaPlanRowValues = HcaFormValues["planItems"][number];
export type HcaParticipantRowValues = HcaFormValues["participants"][number];

export function emptyPlanRow(): HcaPlanRowValues {
  return {
    description: "",
    responsibleMode: "sistema",
    responsibleStaffId: "",
    responsibleManualName: "",
    dueDate: "",
    evidenceNotes: "",
  };
}

export function emptyParticipant(): HcaParticipantRowValues {
  return { kind: "personal", staffId: "", name: "" };
}

/** «Elaboró» por defecto: el usuario actual del sistema o, si no tiene ficha, su nombre escrito. */
export function defaultCreatorParticipant(
  user: { staffId: number; firstName?: string; lastName?: string } | null,
): HcaParticipantRowValues {
  if (user?.staffId) return { kind: "personal", staffId: String(user.staffId), name: "" };
  const manualName = [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim();
  if (manualName.length >= 3) return { kind: "manual", staffId: "", name: manualName };
  return emptyParticipant();
}
