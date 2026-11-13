/** Región de quien usa el panel (división Guatemala, fase 3). */
export interface CurrentRegion {
  id: number;
  code: string;
  name: string;
  isParent: boolean;
  /** «RNC» o «NIT»: etiqueta del dato fiscal del cliente. */
  taxIdLabel: string;
  /** Moneda inicial de retiros y reclamaciones. */
  defaultCurrency: string;
  timeZone: string;
}

/** Regiones del selector y si quien pregunta puede supervisarlas (fase 4). */
export interface RegionListResponse {
  regions: CurrentRegion[];
  canSupervise: boolean;
  /** Si viendo otra región se pueden editar sus datos (interruptor del servidor mientras se corrigen). */
  canEditInView: boolean;
}

/** Lo que se corrige de región: un ticket, una conversación, un cliente o un colaborador. */
export type RegionMoveKind = "ticket" | "conversation" | "client" | "staff";
