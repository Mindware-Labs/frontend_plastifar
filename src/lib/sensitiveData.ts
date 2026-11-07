/**
 * Detecta datos que no deberían salir por correo: tarjetas, cédulas, contraseñas y claves de acceso.
 * Solo avisa; quien envía decide. El RNC no cuenta: es dato comercial que va en facturas.
 */

export type SensitiveKind = "card" | "cedula" | "password" | "secret";

export interface SensitiveFinding {
  kind: SensitiveKind;
  /** Qué es, en palabras: «Número de tarjeta». */
  label: string;
  /** El hallazgo enmascarado, para reconocerlo sin repetirlo entero. */
  sample: string;
}

const LABELS: Record<SensitiveKind, string> = {
  card: "Número de tarjeta",
  cedula: "Cédula",
  password: "Contraseña o PIN",
  secret: "Clave de acceso",
};

function digitsOf(value: string): string {
  return value.replace(/\D/g, "");
}

/** Dígito de control de Luhn: lo usan las tarjetas y también la cédula dominicana. */
export function passesLuhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return digits.length > 0 && sum % 10 === 0;
}

// Prefijo de emisor y largo: sin esto, cualquier número de factura largo con Luhn válido sonaría la alarma.
function looksLikeCard(digits: string): boolean {
  const n = digits.length;
  if (n < 13 || n > 19 || /^(\d)\1+$/.test(digits)) return false;
  const two = Number(digits.slice(0, 2));
  const four = Number(digits.slice(0, 4));
  const visa = digits.startsWith("4") && (n === 13 || n === 16 || n === 19);
  const master = n === 16 && ((two >= 51 && two <= 55) || (four >= 2221 && four <= 2720));
  const amex = n === 15 && (two === 34 || two === 37);
  const discover = n === 16 && (digits.startsWith("6011") || digits.startsWith("65") || (four >= 6440 && four <= 6499));
  const other = (n >= 14 && n <= 19) && (two === 35 || two === 36 || two === 38 || two === 30);
  return (visa || master || amex || discover || other) && passesLuhn(digits);
}

const CARD_CANDIDATE = /\b(?:\d[ -]?){12,18}\d\b/g;
// Con guiones, o pegada a la palabra: un 1-809-555-0101 también tiene once dígitos.
const CEDULA_DASHED = /\b\d{3}-\d{7}-\d\b/g;
const CEDULA_LABELED = /(?:c[ée]dula|c[ée]d\.|identidad)\D{0,15}(\d{3}-?\d{7}-?\d)\b/gi;
const PASSWORD = /\b(contrase[ñn]a|password|passwd|pwd|clave(?: de acceso)?|pin)\s*[:=]\s*(\S{3,})/gi;
const SECRETS: RegExp[] = [
  /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{16,}/g,
  /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{8,}/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\bgh[pousr]_[A-Za-z0-9]{30,}/g,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
  /\b(?:api[_-]?key|secret|token|access[_-]?key)\s*[:=]\s*["']?[A-Za-z0-9_\-/+=]{16,}/gi,
];

function maskTail(digits: string): string {
  return `•••• ${digits.slice(-4)}`;
}

export function findSensitiveData(text: string): SensitiveFinding[] {
  if (!text.trim()) return [];
  const found = new Map<string, SensitiveFinding>();
  const add = (kind: SensitiveKind, sample: string) => {
    const key = `${kind}:${sample}`;
    if (!found.has(key)) found.set(key, { kind, label: LABELS[kind], sample });
  };

  for (const match of text.matchAll(CARD_CANDIDATE)) {
    const digits = digitsOf(match[0]);
    if (looksLikeCard(digits)) add("card", maskTail(digits));
  }

  const cedulas = [...text.matchAll(CEDULA_DASHED)].map((m) => m[0]);
  cedulas.push(...[...text.matchAll(CEDULA_LABELED)].map((m) => m[1]));
  for (const raw of cedulas) {
    const digits = digitsOf(raw);
    if (digits.length === 11 && passesLuhn(digits)) add("cedula", maskTail(digits));
  }

  for (const match of text.matchAll(PASSWORD)) add("password", `${match[1].toLowerCase()}: ••••`);

  for (const pattern of SECRETS) {
    for (const match of text.matchAll(pattern)) add("secret", `${match[0].slice(0, 6)}…`);
  }

  return [...found.values()];
}
