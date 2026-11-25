import { Mail, PenLine, Sparkles } from "lucide-react";
import { applyCannedVariables, type buildCannedVariableContext } from "../../../lib/cannedVariables";
import { formatDateTime } from "../../../lib/format";
import { CannedTemplateInline } from "../CannedTemplateInline";
import { previewSubjectText, splitBodyParagraphs } from "./studioModel";

type CannedVariableContext = ReturnType<typeof buildCannedVariableContext>;

interface StudioPreviewProps {
  title: string;
  body: string;
  suggestedSubject: string;
  categoryName: string;
  badgeStyle: { badge: string; dot: string };
  previewMode: "simulated" | "tokens";
  onPreviewModeChange: (mode: "simulated" | "tokens") => void;
  sampleContext: CannedVariableContext;
  onBackToCompose: () => void;
}

/** MODO: VISTA PREVIA INTERACTIVA DE CORREO */
export function StudioPreview({
  title,
  body,
  suggestedSubject,
  categoryName,
  badgeStyle,
  previewMode,
  onPreviewModeChange,
  sampleContext,
  onBackToCompose,
}: StudioPreviewProps) {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50/60 px-6 pt-4 pb-6 max-sm:px-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-heading text-[13.5px] font-bold text-ink">
              Vista previa de la plantilla
            </h3>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px] font-semibold ${badgeStyle.badge}`}
            >
              <span className={`size-1.5 rounded-full ${badgeStyle.dot}`} />
              {categoryName}
            </span>
          </div>
          <p className="text-[11.5px] text-subtle">
            {previewMode === "simulated"
              ? "Simulación con datos reales del destinatario (cliente@empresa.com)."
              : "Visualización de las etiquetas de variables inteligentes en la plantilla."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-zinc-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => onPreviewModeChange("simulated")}
              className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                previewMode === "simulated"
                  ? "bg-brand-red/10 font-semibold text-brand-red"
                  : "text-zinc-500 hover:text-ink"
              }`}
            >
              <Sparkles className="size-3" />
              <span>Simular envío</span>
            </button>
            <button
              type="button"
              onClick={() => onPreviewModeChange("tokens")}
              className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                previewMode === "tokens"
                  ? "bg-zinc-100 font-semibold text-ink"
                  : "text-zinc-500 hover:text-ink"
              }`}
            >
              <span>Ver variables</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onBackToCompose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[12px] font-medium text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-ink transition-colors cursor-pointer"
          >
            <PenLine className="h-3.5 w-3.5 text-zinc-500" />
            <span>Volver a redacción</span>
          </button>
        </div>
      </div>

      {/* Tarjeta de correo recibido */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-zinc-200/80 bg-white shadow-2xs">
        {/* Header del correo cliente */}
        <div className="border-b border-zinc-100 bg-white p-5 max-sm:p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-red font-heading text-[14px] font-bold text-white shadow-2xs">
                PF
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-x-2">
                  <span className="font-heading text-[14px] font-bold text-ink">
                    {sampleContext.agentName ?? "Soporte Plastifar"}
                  </span>
                  <span className="text-[12px] text-zinc-400">
                    &lt;{sampleContext.agentEmail ?? "soporte@plastifar.com"}&gt;
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-zinc-500">
                  Para:{" "}
                  <span className="font-medium text-ink">{sampleContext.contactEmail}</span>
                </p>
              </div>
            </div>

            <div className="font-heading text-[11px] tabular-nums text-zinc-400">
              {formatDateTime(new Date().toISOString())}
            </div>
          </div>

          <div className="mt-4 border-t border-zinc-100 pt-3">
            <div className="flex items-center justify-between">
              <span className="font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-400">
                Asunto {suggestedSubject.trim() ? "(Sugerido)" : ""}
              </span>
              {suggestedSubject.trim() && (
                <span className="text-[10px] text-brand-red font-medium">
                  Auto-completado en correos nuevos
                </span>
              )}
            </div>
            <h4 className="mt-0.5 font-heading text-[15px] font-semibold text-ink">
              {previewMode === "simulated" ? (
                applyCannedVariables(previewSubjectText(suggestedSubject, title), sampleContext)
              ) : (
                <CannedTemplateInline value={previewSubjectText(suggestedSubject, title)} size="md" />
              )}
            </h4>
          </div>
        </div>

        {/* Cuerpo de la plantilla */}
        <div className="flex-1 overflow-y-auto p-6 max-sm:p-4">
          {body.trim() ? (
            <div className="max-w-2xl space-y-4 font-sans text-[13.5px] leading-[1.75] text-ink">
              {splitBodyParagraphs(body).map((para, i) => (
                <p key={i} className="whitespace-pre-wrap">
                  {previewMode === "simulated" ? (
                    applyCannedVariables(para, sampleContext)
                  ) : (
                    <CannedTemplateInline value={para} size="md" />
                  )}
                </p>
              ))}
            </div>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center text-center">
              <Mail className="h-8 w-8 text-zinc-300" />
              <p className="mt-2 text-[13px] text-zinc-400">
                Escribe el texto de la respuesta en la pestaña "Redacción" para previsualizarlo aquí.
              </p>
            </div>
          )}
        </div>

        {/* Banner inferior de la vista previa */}
        <div className="flex items-center justify-between gap-x-4 border-t border-zinc-100 bg-zinc-50/80 px-4 py-2.5 text-[11.5px] text-subtle max-sm:flex-col max-sm:items-start max-sm:gap-1">
          <span className="font-medium text-ink">Variables inteligentes activas</span>
          <span>
            Al usar la plantilla en un correo, las variables se sustituyen por los datos reales del destinatario
          </span>
        </div>
      </div>
    </div>
  );
}
