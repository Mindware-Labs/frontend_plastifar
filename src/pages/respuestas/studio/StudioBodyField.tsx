import { Mail } from "lucide-react";
import type { Ref } from "react";
import { CANNED_BODY_PLACEHOLDER } from "../../../lib/cannedVariables";
import {
  CannedTemplateBodyEditor,
  type CannedTemplateBodyEditorHandle,
} from "../CannedTemplateBodyEditor";
import { CannedVariableChips } from "../CannedVariableChips";
import { BODY_MAX_LENGTH } from "./studioModel";

interface StudioBodyFieldProps {
  body: string;
  onChange: (value: string) => void;
  stats: { words: number; chars: number };
  editorRef: Ref<CannedTemplateBodyEditorHandle>;
  onInsertVariable: (token: string) => void;
}

export function StudioBodyField({ body, onChange, stats, editorRef, onInsertVariable }: StudioBodyFieldProps) {
  return (
    <div className="flex flex-1 flex-col px-6 py-3.5 max-sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pb-2">
        <span className="flex items-center gap-2 font-heading text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink">
          <span
            aria-hidden
            className="flex size-5 shrink-0 items-center justify-center rounded-md bg-brand-red/10 text-brand-red"
          >
            <Mail className="size-3" strokeWidth={2.25} />
          </span>
          <span>
            Cuerpo del correo <span className="text-brand-red">*</span>
          </span>
        </span>
        <div className="flex items-center gap-2 whitespace-nowrap font-heading text-[10.5px] font-bold tabular-nums text-zinc-400">
          <span>
            {stats.words} {stats.words === 1 ? "palabra" : "palabras"}
          </span>
          <span>·</span>
          <span>{stats.chars}/20,000 caracteres</span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-2xs transition-all hover:border-zinc-300 focus-within:border-zinc-300 focus-within:ring-2 focus-within:ring-brand-red/25">
        <CannedVariableChips onInsert={onInsertVariable} />
        <CannedTemplateBodyEditor
          ref={editorRef}
          value={body}
          maxLength={BODY_MAX_LENGTH}
          onChange={onChange}
          placeholder={CANNED_BODY_PLACEHOLDER}
        />
      </div>
    </div>
  );
}
