import { Building2, Flag, ListChecks, Pencil, Timer, Trash2, type LucideIcon } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Drawer } from "../../../components/ui/Drawer";
import { formatDateTime } from "../../../lib/format";
import type { TaskTemplate } from "../../../types/tasks";
import { TEMPLATE_INHERITED, TEMPLATE_NO_SLA, TemplateStatusBadge } from "./templateCells";

interface TaskTemplateDrawerProps {
  template: TaskTemplate;
  canManage: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function Fact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5">
      <span className="flex items-center gap-1.5 font-heading text-[10px] font-semibold text-faint">
        <Icon aria-hidden className="size-3.5" />
        {label}
      </span>
      <p className="mt-1 break-words text-[13px] font-semibold text-ink">{value}</p>
    </div>
  );
}

/** Resumen lateral de una plantilla, con sus acciones al pie para quien la administra. */
export function TaskTemplateDrawer({ template, canManage, onClose, onEdit, onDelete }: TaskTemplateDrawerProps) {
  return (
    <Drawer
      size="lg"
      eyebrow="Plantilla de tarea"
      title={template.title}
      description={`Actualizada el ${formatDateTime(template.updatedAt)}`}
      onClose={onClose}
      footer={
        canManage
          ? ({ close }) => (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    close();
                    onDelete();
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Eliminar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    close();
                    onEdit();
                  }}
                >
                  <Pencil className="size-3.5" />
                  Editar plantilla
                </Button>
              </>
            )
          : undefined
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white p-4">
          <p className="text-[12px] leading-relaxed text-subtle">
            {template.isActive
              ? "Se ofrece al crear tareas, dentro de un ticket y desde el menú Tareas."
              : "No se ofrece al crear tareas; las ya creadas con ella no cambian."}
          </p>
          <TemplateStatusBadge active={template.isActive} />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Fact icon={Timer} label="Política SLA" value={template.slaPolicyName ?? TEMPLATE_NO_SLA} />
          <Fact icon={Flag} label="Prioridad" value={template.priority ?? "Según la del ticket"} />
          <Fact icon={Building2} label="Departamento" value={template.departmentName ?? TEMPLATE_INHERITED} />
        </div>

        <div className="rounded-xl border border-line bg-white p-4">
          <h4 className="flex items-center gap-2 border-b border-line-soft pb-2.5 font-heading text-[11px] font-semibold text-zinc-700">
            <ListChecks aria-hidden className="size-4 text-faint" />
            Descripción e instrucciones
          </h4>
          <p className="mt-3 whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-ink">{template.instructions}</p>
          {template.attachments.length > 0 && (
            <p className="mt-3 break-words text-[12px] text-subtle">
              Adjuntos: {template.attachments.map((attachment) => attachment.fileName).join(", ")}
            </p>
          )}
        </div>
      </div>
    </Drawer>
  );
}
