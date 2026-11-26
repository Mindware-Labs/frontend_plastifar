export interface XmlNode {
  /** Nombre sin prefijo de espacio de nombres. */
  name: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

const decode = (value: string) =>
  value.replace(/&(#x?[0-9a-f]+|\w+);/gi, (match, code: string) => {
    if (code[0] !== "#") return ENTITIES[code] ?? match;
    const point = parseInt(code.replace(/^#x?/i, ""), code[1].toLowerCase() === "x" ? 16 : 10);
    return point <= 0x10ffff ? String.fromCodePoint(point) : match;
  });

/** Lector mínimo del XML de un .xlsx: en un worker no existe DOMParser. */
export function parseXml(source: string): XmlNode {
  const root: XmlNode = { name: "", attrs: {}, children: [], text: "" };
  const open = [root];
  const tokens = /<!--[\s\S]*?-->|<[?!][^>]*>|<(\/?)([^\s/>]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;

  for (const [, closing, tag, attributes, selfClosing, text] of source.matchAll(tokens)) {
    const parent = open[open.length - 1];
    if (text !== undefined) {
      parent.text += decode(text);
    } else if (closing) {
      if (open.length > 1) open.pop();
    } else if (tag) {
      const node: XmlNode = { name: tag.slice(tag.indexOf(":") + 1), attrs: {}, children: [], text: "" };
      for (const [, key, double, single] of attributes.matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
        node.attrs[key] = decode(double ?? single);
      }
      parent.children.push(node);
      if (!selfClosing) open.push(node);
    }
  }

  return root;
}

/** Primer descendiente siguiendo la ruta de nombres. */
export function child(node: XmlNode | undefined, ...path: string[]): XmlNode | undefined {
  return path.reduce<XmlNode | undefined>((current, name) => current?.children.find((c) => c.name === name), node);
}

export function descendants(node: XmlNode, name: string): XmlNode[] {
  return node.children.flatMap((c) => [...(c.name === name ? [c] : []), ...descendants(c, name)]);
}
