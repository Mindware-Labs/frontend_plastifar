import { WITHDRAWAL_CURRENCIES, WITHDRAWAL_ERROR_ORIGINS, type WithdrawalReason } from "../../../types/withdrawals";

export const WITHDRAWAL_STEPS = [
  { id: 1, label: "Solicitud", hint: "Motivo, fecha y moneda" },
  { id: 2, label: "Productos", hint: "Renglones a retirar" },
] as const;

export const ERROR_ORIGIN_OPTIONS = [
  { value: "", label: "Ninguno (no requiere aprobación)" },
  ...WITHDRAWAL_ERROR_ORIGINS.map((value) => ({ value, label: value })),
];

export const CURRENCY_OPTIONS = WITHDRAWAL_CURRENCIES.map((value) => ({
  value,
  label: value === "DOP" ? "DOP (RD$)" : "USD (US$)",
}));

export const REASON_SUBTITLES: Record<WithdrawalReason, string> = {
  "Por devolución": "Retorno definitivo de mercancía al almacén",
  "Por cambio": "Retiro para reposición o cambio de producto",
};
