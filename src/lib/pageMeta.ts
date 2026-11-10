import type { Crumb } from "./breadcrumbs.ts";
import { DEFAULT_DOCUMENT_TITLE } from "./documentTitle.ts";

export interface PageMeta {
  title: string;
  description: string;
}

const SITE = "Plastifar";
const MAX_LEAF = 60;

const DEFAULT_DESCRIPTION = "Panel interno de Plastifar, S.A. Acceso exclusivo para personal autorizado.";

/** Descripción por sección o vista; la más específica gana. */
const DESCRIPTIONS: Record<string, string> = {
  "Tickets y Tareas": "Gestión de tickets, tareas e incidencias de Plastifar: seguimiento, asignación y cumplimiento de SLA.",
  Tickets: "Listado y seguimiento de tickets: estado, prioridad, responsable y cumplimiento de SLA.",
  Tareas: "Tareas internas y de tickets: responsables, plazos y avance.",
  Reclamaciones: "Registro y análisis de reclamaciones de clientes vinculadas a tickets.",
  Discrepancias: "Investigaciones de discrepancias de producto: líneas, responsables y cierre.",
  Retiros: "Solicitudes de retiro de producto y su seguimiento.",
  HCA: "Hojas de acción correctiva: plan de acción, evidencias y cierre de calidad.",
  Motivos: "Catálogo de motivos de tickets, con su departamento y política SLA.",
  Veredictos: "Catálogo de veredictos para el cierre de tickets.",
  Correo: "Bandeja de correo corporativo: conversaciones, plantillas y envío desde el panel.",
  Bandeja: "Conversaciones de correo recibidas: leer, responder y convertir en tickets.",
  Destacados: "Conversaciones de correo marcadas como destacadas.",
  Enviados: "Correos enviados desde el panel.",
  Archivados: "Conversaciones de correo archivadas.",
  Papelera: "Conversaciones de correo eliminadas.",
  Plantillas: "Plantillas y categorías de respuestas rápidas para el correo.",
  Clientes: "Directorio de clientes: datos, contactos, vendedor asignado e historial.",
  Personal: "Gestión del personal: colaboradores, roles, sedes y departamentos.",
  Colaboradores: "Directorio de colaboradores: datos, departamento, rol y accesos.",
  Roles: "Roles y permisos de acceso del personal.",
  Sedes: "Sedes de la organización.",
  Departamentos: "Departamentos de la organización, su sede y responsable.",
};

function clip(text: string): string {
  return text.length > MAX_LEAF ? `${text.slice(0, MAX_LEAF - 1).trimEnd()}…` : text;
}

/** Título y descripción de una vista a partir de sus migas: «Hoja · Sección · Plastifar». */
export function pageMetaFor(crumbs: Crumb[]): PageMeta {
  if (crumbs.length === 0) return { title: DEFAULT_DOCUMENT_TITLE, description: DEFAULT_DESCRIPTION };

  const parts = crumbs.slice(-2).map((crumb) => clip(crumb.label)).reverse();
  const description =
    [...crumbs].reverse().map((crumb) => DESCRIPTIONS[crumb.label]).find(Boolean) ?? DEFAULT_DESCRIPTION;

  return { title: [...parts, SITE].join(" · "), description };
}
