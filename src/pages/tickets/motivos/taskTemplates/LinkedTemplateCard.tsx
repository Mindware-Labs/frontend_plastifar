import { Building2, FileText, Paperclip, Pencil, Timer, type LucideIcon } from "lucide-react";
import type { TaskTemplate } from "../../../../types/tasks";

function Fact({ icon: Icon, label, value, title }: { icon: LucideIcon; label: string; value: string; title?: string }) {
  return (
    <div className="min-w-0 px-3 py-2" title={title ?? value}>
      <dt className="flex items-center gap-1 font-heading text-[10px] font-semibold text-faint">
        <Icon aria-hidden className="size-3 shrink-0" />
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-[12px] font-semibold text-ink">{value}</dd>
    </div>
  );
}

/** Resumen de la plantilla elegida, con su edición a mano y tres datos del mismo ancho. */
export function LinkedTemplateCard({ template, onEdit }: { template: TaskTemplate | undefined; onEdit: () => void }) {
  if (!template) {
    return (
      <div className="flex min-h-[8.5rem] flex-col items-center justify-center gap-1.5 rounded-card border border-dashed border-line bg-canvas/50 px-4 text-center">
        <FileText aria-hidden className="size-5 text-faint" />
        <p className="text-[12px] text-subtle">Elige una plantilla para ver lo que se creará.</p>
      </div>
    );
  }

  const files = template.attachments.length;

  return (
    <div key={template.id} className="plf-results-in overflow-hidden rounded-card border border-line bg-white">
      <div className="flex items-start gap-3 p-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-[12.5px] font-bold text-ink" title={template.title}>
            {template.title}
          </p>
          <p className="mt-0.5 line-clamp-2 min-h-[2.25rem] whitespace-pre-line break-words text-[12px] leading-[1.125rem] text-subtle">
            {template.instructions}
          </p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          title="Los cambios valen en todos los motivos que usan esta plantilla"
          className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-[11.5px] font-medium text-zinc-700 shadow-2xs outline-none transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-red/25 max-sm:h-9"
        >
          <Pencil aria-hidden className="size-3" />
          Editar
        </button>
      </div>
      <dl className="grid grid-cols-3 divide-x divide-line-soft border-t border-line-soft bg-canvas/60">
        <Fact icon={Timer} label="SLA" value={template.slaPolicyName ?? "Según prioridad"} />
        <Fact icon={Building2} label="Departamento" value={template.departmentName ?? "El del ticket"} />
        <Fact
          icon={Paperclip}
          label="Adjuntos"
          value={files === 0 ? "Ninguno" : `${files} ${files === 1 ? "archivo" : "archivos"}`}
          title={files === 0 ? undefined : template.attachments.map((file) => file.fileName).join(", ")}
        />
      </dl>
      {!template.isActive && (
        <p className="border-t border-line-soft px-3 py-2 text-[11.5px] font-semibold text-brand-red">
          Plantilla oculta: no genera tareas.
        </p>
      )}
    </div>
  );
}
