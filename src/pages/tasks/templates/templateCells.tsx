import { Badge } from "../../../components/ui/Badge";

export function TemplateStatusBadge({ active }: { active: boolean }) {
  return active ? <Badge tone="completed">Disponible</Badge> : <Badge>Oculta</Badge>;
}

export const TEMPLATE_INHERITED = "El del ticket";
export const TEMPLATE_NO_SLA = "Sin SLA asignado";
