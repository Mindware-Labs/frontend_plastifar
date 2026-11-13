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
