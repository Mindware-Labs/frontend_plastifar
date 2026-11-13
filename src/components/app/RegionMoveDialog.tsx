import { useQuery } from "@tanstack/react-query";
import { Globe2 } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "../../api/client";
import { regionsApi } from "../../api/regions";
import { useReceipts } from "../../context/useReceipts";
import { useRegions } from "../../hooks/useRegions";
import type { DepartmentResponse } from "../../types/api";
import type { RegionMoveKind } from "../../types/regions";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";

const WHAT_MOVES: Record<RegionMoveKind, string> = {
  ticket:
    "El ticket pasa con sus formularios, tareas y conversaciones. Departamento, motivo y cliente se buscan en la región destino (el cliente se copia si no existe) y queda sin asignar.",
  conversation: "La conversación pasa entera, con sus notas internas, y queda sin asignar.",
  client: "La ficha pasa con sus contactos. Solo se puede si no tiene casos: los casos se corrigen uno a uno y la ficha se copia sola.",
  staff: "Pasa con un nuevo departamento principal y pierde los accesos de su región actual. Tendrá que volver a iniciar sesión.",
};

interface RegionMoveDialogProps {
  kind: RegionMoveKind;
  id: number;
  /** «el ticket PLT-000123», «el cliente C-001»…: completa el título. */
  subject: string;
  onMoved: (message: string) => void;
  onClose: () => void;
}

/** «Corregir región» (división Guatemala, fase 4): solo lo ve quien supervisa las regiones. */
export function RegionMoveDialog({ kind, id, subject, onMoved, onClose }: RegionMoveDialogProps) {
  const { regions, activeCode } = useRegions();
  const targets = regions.filter((region) => region.code !== activeCode);
  const [chosenTarget, setTarget] = useState<string | null>(null);
  const [chosenDepartment, setDepartment] = useState<number | null>(null);
  const target = targets.find((region) => region.code === chosenTarget) ?? targets[0] ?? null;

  // Los departamentos de la región destino se piden como supervisor de esa región.
  const { data: departments } = useQuery({
    queryKey: ["regions", "move-departments", target?.code],
    queryFn: () =>
      apiRequest<DepartmentResponse[]>("/api/departments", { headers: { "X-Region": target!.code } }),
    enabled: kind === "staff" && target !== null,
  });
  const activeDepartments = (departments ?? []).filter((department) => department.isActive);
  const departmentId = chosenDepartment ?? activeDepartments[0]?.id ?? null;

  return (
    <ConfirmDialog
      tone="warn"
      icon={Globe2}
      eyebrow="Supervisión regional"
      title={`Corregir la región de ${subject}`}
      confirmLabel={target ? `Mover a ${target.name}` : "Mover"}
      description={
        <div className="space-y-3">
          <p>{WHAT_MOVES[kind]}</p>
          {targets.length > 1 ? (
            <label className="block text-[12.5px]">
              Región destino
              <select
                className="mt-1 w-full rounded-md border border-line bg-white px-2 py-1.5"
                value={target?.code ?? ""}
                onChange={(event) => setTarget(event.target.value)}
              >
                {targets.map((region) => (
                  <option key={region.code} value={region.code}>
                    {region.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            target && (
              <p>
                Pasará a <strong className="font-semibold">{target.name}</strong>.
              </p>
            )
          )}
          {kind === "staff" && (
            <label className="block text-[12.5px]">
              Departamento principal en {target?.name ?? "la región destino"}
              <select
                className="mt-1 w-full rounded-md border border-line bg-white px-2 py-1.5"
                value={departmentId ?? ""}
                onChange={(event) => setDepartment(Number(event.target.value))}
              >
                {activeDepartments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      }
      onConfirm={async () => {
        if (!target) throw new Error("No hay otra región a la que mover.");
        const result = await regionsApi.move(kind, id, target.code, departmentId ?? undefined);
        onMoved(result.message);
      }}
      onClose={onClose}
    />
  );
}

/** Botón «Corregir región» de las fichas; no se pinta para quien no supervisa. */
export function RegionMoveButton({ kind, id, subject, onMoved }: Omit<RegionMoveDialogProps, "onClose" | "onMoved"> & { onMoved: () => void }) {
  const { canSupervise } = useRegions();
  const receipts = useReceipts();
  const [open, setOpen] = useState(false);
  if (!canSupervise) return null;

  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)} aria-label="Corregir región" title="Corregir región">
        <Globe2 className="h-[15px] w-[15px]" />
        <span className="hidden 2xl:inline">Corregir región</span>
      </Button>
      {open && (
        <RegionMoveDialog
          kind={kind}
          id={id}
          subject={subject}
          onClose={() => setOpen(false)}
          onMoved={(message) => {
            setOpen(false);
            receipts.done({ action: "Región corregida", title: message });
            onMoved();
          }}
        />
      )}
    </>
  );
}
