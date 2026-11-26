import type { Border, Color, Style } from "exceljs";

export type CellCss = Record<string, string | number>;

// Orden en que Excel numera los colores del tema: fondo 1, texto 1, fondo 2, texto 2 y los acentos.
const THEME_SLOTS = ["lt1", "dk1", "lt2", "dk2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6"];
const OFFICE_THEME = ["ffffff", "000000", "eeece1", "1f497d", "4f81bd", "c0504d", "9bbb59", "8064a2", "4bacc6", "f79646"];

/** Paleta del tema del libro; lo que no se pueda leer cae en el tema clásico de Office. */
export function themePalette(themeXml?: string): string[] {
  return THEME_SLOTS.map((slot, index) => {
    const match = themeXml?.match(
      new RegExp(`<a:${slot}>[\\s\\S]*?(?:srgbClr val|lastClr)="([0-9a-fA-F]{6})"`),
    );
    return match?.[1] ?? OFFICE_THEME[index];
  });
}

/** El tinte de Excel aclara (positivo) u oscurece (negativo) el color base. */
function applyTint(hex: string, tint: number) {
  return [0, 2, 4]
    .map((start) => {
      const channel = parseInt(hex.slice(start, start + 2), 16);
      const mixed = tint < 0 ? channel * (1 + tint) : channel + (255 - channel) * tint;
      return Math.round(mixed).toString(16).padStart(2, "0");
    })
    .join("");
}

export function resolveColor(color: Partial<Color> | undefined, palette: string[]): string | undefined {
  if (!color) return undefined;
  const { argb, theme, tint } = color as Partial<Color> & { tint?: number };
  // Solo hexadecimales: el valor viene de un archivo externo y acaba en un estilo.
  if (argb && /^([0-9a-f]{2})?[0-9a-f]{6}$/i.test(argb)) return `#${argb.slice(-6)}`;
  if (theme === undefined || !palette[theme]) return undefined;
  return `#${tint ? applyTint(palette[theme], tint) : palette[theme]}`;
}

export function borderCss(border: Partial<Border> | undefined, palette: string[]): string | undefined {
  if (!border?.style) return undefined;
  const color = resolveColor(border.color, palette) ?? "#000000";
  if (border.style === "thick") return `3px solid ${color}`;
  if (border.style === "double") return `3px double ${color}`;
  if (border.style.startsWith("medium")) return `2px solid ${color}`;
  if (border.style === "dotted" || border.style === "hair") return `1px dotted ${color}`;
  if (border.style.toLowerCase().includes("dash")) return `1px dashed ${color}`;
  return `1px solid ${color}`;
}

const VERTICAL: Record<string, string> = { top: "top", middle: "middle" };
const HORIZONTAL: Record<string, string> = {
  left: "left",
  center: "center",
  right: "right",
  justify: "justify",
  centerContinuous: "center",
};

/** Fuente, relleno y alineación de la celda; los bordes se resuelven aparte, entre vecinas. */
export function cellCss(style: Partial<Style>, palette: string[], fallbackAlign: string): CellCss {
  const { font, alignment, fill } = style;
  const css: CellCss = {
    textAlign: HORIZONTAL[alignment?.horizontal ?? ""] ?? fallbackAlign,
    verticalAlign: VERTICAL[alignment?.vertical ?? ""] ?? "bottom",
  };

  if (alignment?.wrapText) {
    css.whiteSpace = "pre-wrap";
    css.overflowWrap = "break-word";
  }
  // Solo nombres simples: vienen del archivo y acaban en un estilo.
  if (font?.name && /^[\w -]+$/.test(font.name)) css.fontFamily = `"${font.name}", Calibri, Carlito, sans-serif`;
  if (alignment?.indent) css.paddingLeft = 3 + alignment.indent * 9;

  if (font?.bold) css.fontWeight = 700;
  if (font?.italic) css.fontStyle = "italic";
  const decoration = [font?.underline && "underline", font?.strike && "line-through"].filter(Boolean).join(" ");
  if (decoration) css.textDecoration = decoration;
  // De puntos a píxeles.
  if (font?.size) css.fontSize = Math.round((font.size * 4) / 3);
  const color = resolveColor(font?.color, palette);
  if (color) css.color = color;

  if (fill?.type === "pattern" && fill.pattern !== "none") {
    const background = resolveColor(fill.pattern === "solid" ? fill.fgColor : fill.bgColor, palette);
    if (background) css.backgroundColor = background;
  }

  return css;
}
