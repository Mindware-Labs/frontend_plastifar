const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** Parte del formato que corresponde al número: positivos;negativos;cero. */
function pickSection(format: string, value: number) {
  const sections = format.match(/(?:"[^"]*"|\\.|\[[^\]]*\]|[^;])+/g) ?? [format];
  if (value < 0 && sections.length > 1) return { section: sections[1], signed: false };
  if (value === 0 && sections.length > 2) return { section: sections[2], signed: false };
  return { section: sections[0], signed: value < 0 };
}

/** Quita comillas, escapes, rellenos y colores; deja solo el texto que Excel mostraría. */
function literalText(part: string) {
  return part.replace(
    /"([^"]*)"|\\(.)|\[\$([^\]-]*)[^\]]*\]|\[[^\]]*\]|_.|\*.|([^"\\[_*])/g,
    (_match, quoted?: string, escaped?: string, currency?: string, plain?: string) =>
      quoted ?? escaped ?? currency ?? plain ?? "",
  );
}

export function formatNumber(value: number, format?: string): string {
  // Excel muestra como mucho 11 cifras en formato General: así no asoma el ruido de coma flotante.
  const general = String(Number(value.toPrecision(11)));
  if (!format || /^(general|@)$/i.test(format)) return general;

  const { section, signed } = pickSection(format, value);
  // Los dígitos entre comillas o corchetes son texto, no parte de la máscara.
  const masked = section.replace(/"[^"]*"|\\.|\[[^\]]*\]|_.|\*./g, (token) => "~".repeat(token.length));
  const pattern = /[#0?](?:[#0?,.]*[#0?,])?(?:\.[#0?]*)?/.exec(masked);
  if (!pattern) return literalText(section) || general;
  // Notación científica y fracciones quedan como el número tal cual.
  if (/[#0?][eE][+-]|[#0?]\s*\/\s*[#0?\d]/.test(masked)) return general;

  const mask = pattern[0];
  const [integerMask, decimalMask = ""] = mask.split(".");
  const percent = masked.includes("%");
  // Cada coma al final de la máscara divide entre mil.
  const thousands = /,*$/.exec(mask)![0].length;
  const scaled = (Math.abs(value) * (percent ? 100 : 1)) / 1000 ** thousands;

  const digits = scaled.toLocaleString("en-US", {
    minimumIntegerDigits: Math.min(Math.max((integerMask.match(/0/g) ?? []).length, 1), 21),
    minimumFractionDigits: Math.min((decimalMask.match(/0/g) ?? []).length, 20),
    maximumFractionDigits: Math.min((decimalMask.match(/[#0?]/g) ?? []).length, 20),
    useGrouping: /[#0?],[#0?]/.test(integerMask),
  });

  const prefix = literalText(section.slice(0, pattern.index));
  const suffix = literalText(section.slice(pattern.index + mask.length));
  return `${signed ? "-" : ""}${prefix}${digits}${suffix}`;
}

/** Las fechas de Excel llegan en UTC: se leen en UTC para no correr el día. */
export function formatDate(date: Date, format?: string): string {
  if (Number.isNaN(date.getTime())) return "";

  let code = (format ?? "").split(";")[0].replace(/\[\$[^\]]*\]|\[(?![hms]+\])[^\]]*\]|_.|\*./gi, "");
  // El formato corto de Excel depende del equipo de quien lo abre: aquí va día/mes/año.
  if (!code || /^(general|mm-dd-yy)$/i.test(code)) code = "dd/mm/yyyy";
  if (/^m\/d\/yy h:mm$/i.test(code)) code = "dd/mm/yyyy h:mm";

  const tokens = code.match(/"[^"]*"|\\.|\[[hms]+\]|am\/pm|a\/p|y+|m+|d+|h+|s+|./gi) ?? [];
  const twelveHour = tokens.some((token) => /^(am\/pm|a\/p)$/i.test(token));
  const kinds = tokens.map((token) => /^\[?([ymdhs])/i.exec(token)?.[1].toLowerCase() ?? "");
  const pad = (value: number, length: number) => String(value).padStart(length > 1 ? 2 : 1, "0");

  return tokens
    .map((token, position) => {
      if (token.startsWith('"')) return token.slice(1, -1);
      if (token.startsWith("\\")) return token.slice(1);
      // Duración acumulada: Excel cuenta desde el 30/12/1899.
      if (/^\[h+\]$/i.test(token)) return String(Math.floor((date.getTime() - Date.UTC(1899, 11, 30)) / 3_600_000));
      if (/^(am\/pm|a\/p)$/i.test(token)) return date.getUTCHours() < 12 ? "a. m." : "p. m.";

      const length = token.replace(/[[\]]/g, "").length;
      switch (kinds[position]) {
        case "y":
          return length > 2 ? String(date.getUTCFullYear()) : pad(date.getUTCFullYear() % 100, 2);
        case "d": {
          if (length < 3) return pad(date.getUTCDate(), length);
          const day = DAYS[date.getUTCDay()];
          return length === 3 ? day.slice(0, 3) : day;
        }
        case "h": {
          const hours = date.getUTCHours();
          return pad(twelveHour ? hours % 12 || 12 : hours, length);
        }
        case "s":
          return pad(date.getUTCSeconds(), length);
        case "m": {
          // Una «m» junto a horas o segundos son minutos; si no, es el mes.
          const previous = kinds.slice(0, position).findLast(Boolean);
          const next = kinds.slice(position + 1).find(Boolean);
          if (length < 3 && (previous === "h" || next === "s")) return pad(date.getUTCMinutes(), length);
          if (length < 3) return pad(date.getUTCMonth() + 1, length);
          const month = MONTHS[date.getUTCMonth()];
          if (length === 3) return month.slice(0, 3);
          return length === 5 ? month[0] : month;
        }
        default:
          return token;
      }
    })
    .join("");
}
