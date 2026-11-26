import JSZip from "jszip";
import { themePalette, type CellCss } from "./cellStyle.ts";
import type { AnchorPoint, DrawingContent, RawDrawing } from "./drawingLayout.ts";
import { child, descendants, parseXml, type XmlNode } from "./xml.ts";

// Unidades de Excel (EMU) por píxel.
const EMU = 9525;
const IMAGE_TYPES: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", webp: "image/webp",
};
// Nombres de color del tema en el orden de la paleta, con sus alias.
const SCHEME: Record<string, number> = {
  lt1: 0, bg1: 0, dk1: 1, tx1: 1, lt2: 2, bg2: 2, dk2: 3, tx2: 3,
  accent1: 4, accent2: 5, accent3: 6, accent4: 7, accent5: 8, accent6: 9,
};
const PRESET_COLORS: Record<string, string> = { black: "000000", white: "ffffff", red: "ff0000" };

interface Context {
  zip: JSZip;
  palette: string[];
  /** Grosor de las líneas que define el tema, para las formas que no traen el suyo. */
  lineWidths: number[];
}

const readXml = async (zip: JSZip, path: string) => {
  const source = await zip.file(path)?.async("string");
  return source === undefined ? undefined : parseXml(source);
};

/** Relaciones de una parte del paquete: id → ruta completa. */
async function relations(zip: JSZip, part: string) {
  const slash = part.lastIndexOf("/");
  const xml = await readXml(zip, `${part.slice(0, slash)}/_rels${part.slice(slash)}.rels`);
  const found = new Map<string, { type: string; path: string }>();
  for (const rel of xml ? descendants(xml, "Relationship") : []) {
    const { Id, Type = "", Target = "" } = rel.attrs;
    const path = new URL(Target, `file:///${part}`).pathname.slice(1);
    found.set(Id, { type: Type.slice(Type.lastIndexOf("/") + 1), path: decodeURIComponent(path) });
  }
  return found;
}

function color(parent: XmlNode | undefined, context: Context): string | undefined {
  const node = parent?.children.find((c) => c.name.endsWith("Clr"));
  if (!node) return undefined;
  const { val = "", lastClr } = node.attrs;
  const hex =
    node.name === "schemeClr" ? context.palette[SCHEME[val]] :
    node.name === "srgbClr" ? val :
    node.name === "prstClr" ? PRESET_COLORS[val] : lastClr;
  if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return undefined;

  const factor = (name: string, fallback: number) => Number(child(node, name)?.attrs.val ?? fallback) / 100_000;
  const scale = factor("lumMod", 100_000);
  const shift = factor("lumOff", 0) * 255;
  const channels = [0, 2, 4].map((at) =>
    Math.min(Math.round(parseInt(hex.slice(at, at + 2), 16) * scale + shift), 255).toString(16).padStart(2, "0"),
  );
  return `#${channels.join("")}`;
}

function outline(shape: XmlNode, context: Context) {
  const line = child(shape, "spPr", "ln");
  if (child(line, "noFill")) return null;
  const reference = child(shape, "style", "lnRef");
  const index = Number(reference?.attrs.idx ?? 0);
  const stroke = color(child(line, "solidFill"), context) ?? (index > 0 ? color(reference, context) : undefined);
  if (!stroke && !line) return null;
  const emu = Number(line?.attrs.w ?? context.lineWidths[index - 1] ?? EMU);
  return { color: stroke ?? "#000000", width: Math.max(Math.round((emu / EMU) * 10) / 10, 1) };
}

function shapeContent(shape: XmlNode, context: Context): DrawingContent {
  const properties = child(shape, "spPr");
  const transform = child(properties, "xfrm");
  const preset = child(properties, "prstGeom")?.attrs.prst ?? "";
  const border = outline(shape, context);

  if (shape.name === "cxnSp" || preset === "line") {
    return {
      kind: "line",
      color: border?.color ?? "#000000",
      strokeWidth: border?.width ?? 1,
      flipH: transform?.attrs.flipH === "1",
      flipV: transform?.attrs.flipV === "1",
    };
  }

  const css: CellCss = {};
  const reference = child(shape, "style", "fillRef");
  const fill = child(properties, "noFill")
    ? undefined
    : (color(child(properties, "solidFill"), context) ??
      (Number(reference?.attrs.idx ?? 0) > 0 ? color(reference, context) : undefined));
  if (fill) css.backgroundColor = fill;
  if (border) css.border = `${border.width}px solid ${border.color}`;
  if (preset === "ellipse") css.borderRadius = "50%";
  if (preset === "roundRect") css.borderRadius = 8;
  const rotation = Number(transform?.attrs.rot ?? 0) / 60_000;
  if (rotation) css.transform = `rotate(${rotation}deg)`;

  const body = child(shape, "txBody");
  const paragraphs = body?.children.filter((c) => c.name === "p") ?? [];
  const text = paragraphs.map((p) => descendants(p, "t").map((t) => t.text).join("")).join("\n").trim();
  if (text) {
    const run = descendants(body!, "rPr")[0];
    const align = child(paragraphs[0], "pPr")?.attrs.algn;
    const anchor = child(body, "bodyPr")?.attrs.anchor;
    css.color = color(child(run, "solidFill"), context) ?? color(child(shape, "style", "fontRef"), context) ?? "#000000";
    // El tamaño viene en centésimas de punto.
    css.fontSize = Math.round((Number(run?.attrs.sz ?? 1100) / 100) * (4 / 3));
    if (run?.attrs.b === "1") css.fontWeight = 700;
    css.textAlign = align === "ctr" ? "center" : align === "r" ? "right" : "left";
    css.justifyContent = anchor === "ctr" ? "center" : anchor === "b" ? "flex-end" : "flex-start";
  }

  return { kind: "shape", css, text };
}

type Frame = RawDrawing["frame"];

/** Recorre una forma, imagen o grupo y devuelve cada pieza con la porción del ancla que ocupa. */
async function contents(
  node: XmlNode,
  frame: Frame,
  images: Map<string, { path: string }>,
  context: Context,
): Promise<{ frame: Frame; content: DrawingContent }[]> {
  const hidden = node.children.some((c) => child(c, "cNvPr")?.attrs.hidden === "1");
  if (hidden) return [];

  if (node.name === "pic") {
    const id = child(node, "blipFill", "blip")?.attrs["r:embed"];
    const path = id ? images.get(id)?.path : undefined;
    const type = IMAGE_TYPES[path?.split(".").pop()?.toLowerCase() ?? ""];
    const data = type ? await context.zip.file(path!)?.async("base64") : undefined;
    return data ? [{ frame, content: { kind: "image", src: `data:${type};base64,${data}` } }] : [];
  }

  if (node.name === "sp" || node.name === "cxnSp") return [{ frame, content: shapeContent(node, context) }];

  if (node.name !== "grpSp") return [];

  const transform = child(node, "grpSpPr", "xfrm");
  const origin = child(transform, "chOff")?.attrs;
  const extent = child(transform, "chExt")?.attrs;
  if (!origin || !extent) return [];

  const parts = await Promise.all(
    node.children.map((item) => {
      const own = child(item, item.name === "grpSp" ? "grpSpPr" : "spPr", "xfrm");
      const offset = child(own, "off")?.attrs;
      const size = child(own, "ext")?.attrs;
      if (!offset || !size) return [];
      const inner: Frame = {
        x: frame.x + (frame.width * (Number(offset.x) - Number(origin.x))) / Number(extent.cx || 1),
        y: frame.y + (frame.height * (Number(offset.y) - Number(origin.y))) / Number(extent.cy || 1),
        width: (frame.width * Number(size.cx)) / Number(extent.cx || 1),
        height: (frame.height * Number(size.cy)) / Number(extent.cy || 1),
      };
      return contents(item, inner, images, context);
    }),
  );
  return parts.flat();
}

function anchorPoint(node: XmlNode | undefined): AnchorPoint | undefined {
  if (!node) return undefined;
  const read = (name: string) => Number(child(node, name)?.text ?? 0);
  return { col: read("col"), row: read("row"), x: read("colOff") / EMU, y: read("rowOff") / EMU };
}

async function readDrawingPart(part: string, context: Context): Promise<RawDrawing[]> {
  const xml = await readXml(context.zip, part);
  const sheetDrawing = child(xml, "wsDr");
  if (!sheetDrawing) return [];
  const images = await relations(context.zip, part);
  const found: RawDrawing[] = [];

  // El orden del archivo es el de apilado.
  for (const anchor of sheetDrawing.children) {
    const position = child(anchor, "pos")?.attrs;
    const from =
      anchorPoint(child(anchor, "from")) ??
      (position && { col: 0, row: 0, x: Number(position.x) / EMU, y: Number(position.y) / EMU });
    if (!from) continue;
    const to = anchorPoint(child(anchor, "to"));
    const ext = child(anchor, "ext")?.attrs;
    const size = ext && { width: Number(ext.cx) / EMU, height: Number(ext.cy) / EMU };

    for (const item of anchor.children) {
      for (const piece of await contents(item, { x: 0, y: 0, width: 1, height: 1 }, images, context)) {
        found.push({ from, to, size, ...piece });
      }
    }
  }

  return found;
}

/** Imágenes y formas de cada hoja, por nombre; la librería de lectura no entrega las formas. */
export async function readDrawings(data: ArrayBuffer | Uint8Array): Promise<Map<string, RawDrawing[]>> {
  const zip = await JSZip.loadAsync(data);
  const theme = await readXml(zip, "xl/theme/theme1.xml");
  const themeSource = await zip.file("xl/theme/theme1.xml")?.async("string");
  const context: Context = {
    zip,
    palette: themePalette(themeSource),
    lineWidths: theme ? descendants(theme, "lnStyleLst").flatMap((list) => list.children.map((l) => Number(l.attrs.w))) : [],
  };

  const workbook = await readXml(zip, "xl/workbook.xml");
  const sheetPaths = await relations(zip, "xl/workbook.xml");
  const result = new Map<string, RawDrawing[]>();

  for (const sheet of workbook ? descendants(workbook, "sheet") : []) {
    const path = sheetPaths.get(sheet.attrs["r:id"])?.path;
    if (!path) continue;
    const parts = [...(await relations(zip, path)).values()].filter((rel) => rel.type === "drawing");
    const drawings = await Promise.all(parts.map((rel) => readDrawingPart(rel.path, context)));
    result.set(sheet.attrs.name, drawings.flat());
  }

  return result;
}
