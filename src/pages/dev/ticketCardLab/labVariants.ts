import type { ComponentType } from "react";
import { TicketCard } from "../../tickets/list/TicketCard";
import { BentoCard } from "./variants/BentoCard";
import { CompactCard } from "./variants/CompactCard";
import { SymmetryCard } from "./variants/SymmetryCard";
import { UrgencyStripCard } from "./variants/UrgencyStripCard";
import type { TicketCardVariantProps } from "./variants/variantParts";

export interface CardVariant {
  id: string;
  name: string;
  short: string;
  summary: string;
  source: string;
  Card: ComponentType<TicketCardVariantProps>;
}

/** Para probar otro diseño: crea su componente en variants/ con TicketCardVariantProps y agrégalo aquí. */
export const CARD_VARIANTS: CardVariant[] = [
  {
    id: "actual",
    name: "Actual",
    short: "Actual",
    summary: "La tarjeta en producción. Lo que cambies en TicketCard.tsx se ve aquí al guardar.",
    source: "src/pages/tickets/list/TicketCard.tsx",
    Card: TicketCard,
  },
  {
    id: "bento",
    name: "Propuesta C · Bento",
    short: "Propuesta C",
    summary: "Barra superior con código y estado, riel de luz según urgencia, bloques bento sin filetes (contexto, operación y SLA con barra de plazo) y pie anclado.",
    source: "src/pages/dev/ticketCardLab/variants/BentoCard.tsx",
    Card: BentoCard,
  },
  {
    id: "simetria",
    name: "C anterior · Simetría",
    short: "C anterior",
    summary: "Sin productos: código y estado, asunto en negrita, cliente en un bloque con fondo de columnas espejo y debajo los pares Departamento/Motivo y Prioridad/Compromiso.",
    source: "src/pages/dev/ticketCardLab/variants/SymmetryCard.tsx",
    Card: SymmetryCard,
  },
  {
    id: "franja",
    name: "Propuesta A · Franja de urgencia",
    short: "Propuesta A",
    summary: "SLA y prioridad en una franja propia que solo toma color cuando hay prisa; los datos pierden las versalitas.",
    source: "src/pages/dev/ticketCardLab/variants/UrgencyStripCard.tsx",
    Card: UrgencyStripCard,
  },
  {
    id: "compacta",
    name: "Propuesta B · Compacta",
    short: "Propuesta B",
    summary: "Un tercio más baja: cliente y SLA comparten línea y el resto va en una línea de contexto.",
    source: "src/pages/dev/ticketCardLab/variants/CompactCard.tsx",
    Card: CompactCard,
  },
];
