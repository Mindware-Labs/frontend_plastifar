import { WITHDRAWAL_CURRENCIES, WITHDRAWAL_ERROR_ORIGINS, type WithdrawalReason } from "../../../types/withdrawals";

export const WITHDRAWAL_STEPS = [
  { id: 1, label: "Solicitud", hint: "Motivo, fecha y moneda" },
  { id: 2, label: "Productos", hint: "Renglones a retirar" },
] as const;

export const ERROR_ORIGIN_OPTIONS = [
  { value: "", label: "Ninguno (no requiere aprobación)" },
  ...WITHDRAWAL_ERROR_ORIGINS.map((value) => ({ value, label: value })),
];

const CURRENCY_LABELS: Record<string, string> = { DOP: "DOP (RD$)", USD: "USD (US$)", GTQ: "GTQ (Q)" };

export const CURRENCY_OPTIONS = WITHDRAWAL_CURRENCIES.map((value) => ({
  value,
  label: CURRENCY_LABELS[value] ?? value,
}));

export const REASON_SUBTITLES: Record<WithdrawalReason, string> = {
  "Por devolución": "Retorno definitivo de mercancía al almacén",
  "Por cambio": "Retiro para reposición o cambio de producto",
};
