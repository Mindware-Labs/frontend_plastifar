import React, { useMemo, useState } from "react";
import { splitTextQuote } from "../../lib/emailQuotes";

interface FormattedTicketBodyProps {
  text?: string | null;
  html?: string | null;
}

/** Renderizado estructurado del cuerpo del ticket con soporte para prosa y listas. */
export function FormattedTicketBody({ text, html }: FormattedTicketBodyProps) {
  const content = useMemo(() => {
    if (text && text.trim().length > 0) {
      return text;
    }
    if (html && html.trim().length > 0) {
      // Los saltos de bloque se vuelven lineas antes de dejar solo el texto; el parser no ejecuta nada.
      const withBreaks = html.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n\n");
      return new DOMParser().parseFromString(withBreaks, "text/html").body.textContent ?? "";
    }
    return "";
  }, [text, html]);

  // El historial que el cliente arrastra al responder se pliega; el mensaje nuevo se lee primero.
  const split = useMemo(() => splitTextQuote(content), [content]);
  const [showQuoted, setShowQuoted] = useState(false);

  const blocks = useMemo(() => {
    const normalized = split.body.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
    if (!normalized) return [];
    return normalized.split(/\n{2,}/);
  }, [split.body]);

  if (!content.trim()) {
    return null;
  }

  const renderInline = (inlineText: string): React.ReactNode => {
    // Detecta URLs, negritas (**texto**) e itálicas (*texto*)
    const tokens = inlineText.split(/(https?:\/\/[^\s<]+|\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return tokens.map((token, i) => {
      if (/^https?:\/\//i.test(token)) {
        return (
          <a
            key={i}
            href={token}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-brand-red underline decoration-brand-red/40 transition-colors hover:decoration-brand-red"
          >
            {token}
          </a>
        );
      }
      if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
        return (
          <strong key={i} className="font-semibold text-ink">
            {token.slice(2, -2)}
          </strong>
        );
      }
      if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
        return (
          <em key={i} className="italic text-ink">
            {token.slice(1, -1)}
          </em>
        );
      }
      return token;
    });
  };

  const isBulletLine = (line: string) => /^[-*•–]\s+/.test(line);
  const isNumberedLine = (line: string) => /^\d+[.)]\s+/.test(line);
  const isKeyValueLine = (line: string) => /^[A-Za-zÁ-ÿ0-9\s#_-]{2,30}:\s*.+$/.test(line);

  return (
    <div className="w-full space-y-2 break-words leading-relaxed text-zinc-800">
      {blocks.map((block, bIndex) => {
        const lines = block
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);

        if (lines.length === 0) return null;

        // Caso A: Todas las líneas son viñetas
        if (lines.every(isBulletLine)) {
          return (
            <ul key={bIndex} className="my-1.5 list-disc space-y-0.5 pl-5">
              {lines.map((l, lIndex) => (
                <li key={lIndex} className="pl-1">
                  {renderInline(l.replace(/^[-*•–]\s+/, ""))}
                </li>
              ))}
            </ul>
          );
        }

        // Caso B: Primera línea encabezado y el resto viñetas
        if (lines.length > 1 && !isBulletLine(lines[0]) && lines.slice(1).every(isBulletLine)) {
          return (
            <div key={bIndex} className="space-y-1.5">
              <p>{renderInline(lines[0])}</p>
              <ul className="list-disc space-y-1 pl-5">
                {lines.slice(1).map((l, lIndex) => (
                  <li key={lIndex} className="pl-1">
                    {renderInline(l.replace(/^[-*•–]\s+/, ""))}
                  </li>
                ))}
              </ul>
            </div>
          );
        }

        // Caso C: Todas las líneas son numeradas
        if (lines.every(isNumberedLine)) {
          return (
            <ol key={bIndex} className="my-1.5 list-decimal space-y-0.5 pl-5">
              {lines.map((l, lIndex) => (
                <li key={lIndex} className="pl-1">
                  {renderInline(l.replace(/^\d+[.)]\s+/, ""))}
                </li>
              ))}
            </ol>
          );
        }

        // Caso D: Primera línea encabezado y el resto numeradas
        if (lines.length > 1 && !isNumberedLine(lines[0]) && lines.slice(1).every(isNumberedLine)) {
          return (
            <div key={bIndex} className="space-y-1.5">
              <p>{renderInline(lines[0])}</p>
              <ol className="list-decimal space-y-1 pl-5">
                {lines.slice(1).map((l, lIndex) => (
                  <li key={lIndex} className="pl-1">
                    {renderInline(l.replace(/^\d+[.)]\s+/, ""))}
                  </li>
                ))}
              </ol>
            </div>
          );
        }

        // Caso E: Formato clave-valor estructurado
        if (lines.length >= 2 && lines.every(isKeyValueLine)) {
          return (
            <div key={bIndex} className="my-1.5 space-y-1">
              {lines.map((l, lIndex) => {
                const colonIdx = l.indexOf(":");
                const key = l.slice(0, colonIdx);
                const val = l.slice(colonIdx + 1);
                return (
                  <div key={lIndex} className="flex flex-wrap items-baseline gap-1.5">
                    <span className="font-semibold text-ink">{key}:</span>
                    <span>{renderInline(val.trim())}</span>
                  </div>
                );
              })}
            </div>
          );
        }

        // Caso F: Bloque de despedida / firma corta intencional (líneas breves, <= 45 caracteres)
        const hasLongLine = lines.some((l) => l.length > 45);
        const isSignatureOrShortBlock =
          !hasLongLine &&
          lines.length <= 4 &&
          (lines[0].endsWith(",") || lines[0].endsWith(":") || lines.length <= 2);

        if (isSignatureOrShortBlock) {
          return (
            <p key={bIndex} className="leading-relaxed">
              {lines.map((l, lIndex) => (
                <React.Fragment key={lIndex}>
                  {lIndex > 0 && <br />}
                  {renderInline(l)}
                </React.Fragment>
              ))}
            </p>
          );
        }

        // Desenvuelve saltos artificiales para flujo continuo del texto.
        const joinedProse = lines.join(" ");
        return (
          <p key={bIndex} className="leading-relaxed">
            {renderInline(joinedProse)}
          </p>
        );
      })}

      {split.quoted && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowQuoted((open) => !open)}
            aria-expanded={showQuoted}
            className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[11.5px] text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800"
          >
            {showQuoted ? "Ocultar texto citado" : "Mostrar texto citado"}
          </button>
          {showQuoted && (
            <div className="mt-2 whitespace-pre-wrap border-l-2 border-zinc-200 pl-3 text-[12.5px] leading-relaxed text-zinc-500">
              {split.quoted}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
