import { CopyButton } from "../../../../components/ui/CopyButton";

/** Botón de copiar con el tono gris claro que usa la ficha del ticket. */
export function TicketCopyButton({ text, label }: { text: string; label: string }) {
  return <CopyButton text={text} label={label} toneClassName="text-zinc-400" className="cursor-pointer" />;
}
