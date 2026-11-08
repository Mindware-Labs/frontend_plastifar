import { AlertTriangle, Plus, Truck, Wrench, type LucideIcon } from "lucide-react";
import type { EnterpriseFormPickerKey } from "../../../lib/enterpriseFormDrafts";

/** Formato oficial que se puede iniciar desde la pestaña Formularios. */
export interface OfficialFormEntry {
  key: EnterpriseFormPickerKey;
  code: string;
  codeColor: string;
  title: string;
  description: string;
  dept: string;
  icon: LucideIcon;
  btnLabel: string;
}

export const OFFICIAL_FORMS: readonly OfficialFormEntry[] = [
  {
    key: "Reclamacion",
    code: "PF-FOR-034",
    codeColor: "text-brand-red",
    title: "Reclamación de Clientes",
    description:
      "Para quejas por averías, calidad de producto, cantidades facturadas vs recibidas o discrepancias de empaque.",
    dept: "Oficial Plastifar",
    icon: Plus,
    btnLabel: "Iniciar reclamación",
  },
  {
    key: "RetiroMercancia",
    code: "PF-FOR-068",
    codeColor: "text-blue-600",
    title: "Solicitud de Retiro de Mercancía",
    description:
      "Autorización formal para retirar mercancía física en las instalaciones del cliente por devolución o cambio.",
    dept: "Logística & Almacén",
    icon: Truck,
    btnLabel: "Iniciar retiro",
  },
  {
    key: "DiscrepanciaCarga",
    code: "PF-FOR-291",
    codeColor: "text-purple-600",
    title: "Discrepancia de Cargas",
    description:
      "Investigación operativa de sobrantes o faltantes en despachos de pedidos, con chequeo de seguridad de 9 puntos.",
    dept: "Despacho & Seguridad",
    icon: AlertTriangle,
    btnLabel: "Iniciar discrepancia",
  },
  {
    key: "Hca",
    code: "PF-FOR-109",
    codeColor: "text-emerald-600",
    title: "Hecho, Causa y Acción (HCA)",
    description:
      "Acción correctiva interna del departamento de Calidad: análisis de causas raíz, plan de acción y verificación.",
    dept: "Aseguramiento de Calidad",
    icon: Wrench,
    btnLabel: "Iniciar hoja HCA",
  },
];

/** Catálogo con el formulario sugerido por el motivo del ticket en primer lugar. */
export function sortOfficialForms(suggested: string | null | undefined): OfficialFormEntry[] {
  if (!suggested) return [...OFFICIAL_FORMS];
  return [...OFFICIAL_FORMS].sort((a, b) => {
    if (a.key === suggested) return -1;
    if (b.key === suggested) return 1;
    return 0;
  });
}
