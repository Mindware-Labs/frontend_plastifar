import type { RefObject } from "react";
import type { CategoriaResponseItem } from "../../../types/api";
import type { CannedTemplateBodyEditorHandle } from "../CannedTemplateBodyEditor";
import { StudioBodyField } from "./StudioBodyField";
import { StudioCategoryPicker } from "./StudioCategoryPicker";
import { StudioSubjectField } from "./StudioSubjectField";
import { StudioTitleField } from "./StudioTitleField";

interface StudioComposeTabProps {
  title: string;
  onTitleChange: (value: string) => void;
  titleRef: RefObject<HTMLInputElement | null>;
  autoFocusTitle: boolean;
  categories: CategoriaResponseItem[];
  selectedCategoryId: number | null;
  categoryName: string;
  onSelectGeneral: () => void;
  onSelectCategory: (category: CategoriaResponseItem) => void;
  onCreateCategory: () => void;
  suggestedSubject: string;
  onSubjectChange: (value: string) => void;
  body: string;
  onBodyChange: (value: string) => void;
  stats: { words: number; chars: number };
  bodyEditorRef: RefObject<CannedTemplateBodyEditorHandle | null>;
}

export function StudioComposeTab({
  title,
  onTitleChange,
  titleRef,
  autoFocusTitle,
  categories,
  selectedCategoryId,
  categoryName,
  onSelectGeneral,
  onSelectCategory,
  onCreateCategory,
  suggestedSubject,
  onSubjectChange,
  body,
  onBodyChange,
  stats,
  bodyEditorRef,
}: StudioComposeTabProps) {
  return (
    <div className="flex flex-1 flex-col">
      {/* 1. Nombre de la plantilla */}
      <StudioTitleField title={title} onChange={onTitleChange} inputRef={titleRef} autoFocus={autoFocusTitle} />

      {/* 2. Categoría temática */}
      <StudioCategoryPicker
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        categoryName={categoryName}
        onSelectGeneral={onSelectGeneral}
        onSelectCategory={onSelectCategory}
        onCreateCategory={onCreateCategory}
      />

      {/* 3. Asunto sugerido (opcional) */}
      <StudioSubjectField value={suggestedSubject} onChange={onSubjectChange} />

      {/* 4. Cuerpo del correo con Variables Inteligentes */}
      <StudioBodyField
        body={body}
        onChange={onBodyChange}
        stats={stats}
        editorRef={bodyEditorRef}
        onInsertVariable={(token) => {
          bodyEditorRef.current?.insertVariable(token);
        }}
      />
    </div>
  );
}
