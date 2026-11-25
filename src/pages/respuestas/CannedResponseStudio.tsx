import { useId, useMemo, useRef, useState } from "react";
import { createPortal } from "../../lib/portal";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { useAuth } from "../../context/useAuth";
import { useDialogMotion } from "../../hooks/useDialogMotion";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useVisibleViewport } from "../../hooks/useVisibleViewport";
import { buildCannedVariableContext } from "../../lib/cannedVariables";
import type { CannedResponseResponse } from "../../types/api";
import { parseCanned } from "./cannedHelpers";
import { CategoriaModal } from "./CategoriaModal";
import type { CannedTemplateBodyEditorHandle } from "./CannedTemplateBodyEditor";
import { StudioComposeTab } from "./studio/StudioComposeTab";
import { StudioFooter } from "./studio/StudioFooter";
import { StudioHeader } from "./studio/StudioHeader";
import { StudioPreview } from "./studio/StudioPreview";
import { computeBodyStats } from "./studio/studioModel";
import { useStudioCategories } from "./studio/useStudioCategories";
import { useStudioSave } from "./studio/useStudioSave";
import { useStudioShortcuts } from "./studio/useStudioShortcuts";

interface CannedResponseStudioProps {
  /** Presente = edición; ausente = nueva respuesta rápida. */
  item?: CannedResponseResponse;
  /** Datos iniciales (por ejemplo, para duplicar una plantilla existente). */
  initialData?: {
    title: string;
    body: string;
    categoryId?: number | null;
  };
  onClose: () => void;
  onSaved: () => void;
}

export function CannedResponseStudio({ item, initialData, onClose, onSaved }: CannedResponseStudioProps) {
  const isEdit = item !== undefined;
  const { user } = useAuth();
  const { isExiting, requestClose, scrimRef, panelRef } = useDialogMotion(onClose, { variant: "drawer" });
  // Teléfono: la capa mide solo lo visible (sin teclado), así el pie con Guardar nunca queda tapado.
  const phone = useIsMobile(639);
  const viewport = useVisibleViewport();

  const rawInit = useMemo(() => {
    const rawTitle = item?.title ?? initialData?.title ?? "";
    const rawBody = item?.body ?? initialData?.body ?? "";
    return parseCanned(rawTitle, rawBody, item?.categoryName);
  }, [item, initialData]);

  const {
    dbCategories,
    selectedCategoryId,
    setSelectedCategoryId,
    categoryName,
    setCategoryName,
    badgeStyle,
    loadCategories,
  } = useStudioCategories(item?.categoryId ?? initialData?.categoryId ?? null, rawInit.category);
  const [title, setTitle] = useState(rawInit.cleanTitle);
  const [suggestedSubject, setSuggestedSubject] = useState(rawInit.suggestedSubject ?? "");
  const [body, setBody] = useState(rawInit.cleanBody);
  const [activeTab, setActiveTab] = useState<"compose" | "preview">("compose");
  const [previewMode, setPreviewMode] = useState<"simulated" | "tokens">("simulated");
  const [isMaximized, setIsMaximized] = useState(false);
  const [createCategoryModalOpen, setCreateCategoryModalOpen] = useState(false);

  const titleId = useId();
  const bodyEditorRef = useRef<CannedTemplateBodyEditorHandle>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const sampleContext = useMemo(
    () =>
      buildCannedVariableContext({
        user,
        contactName: "María Pérez",
        contactEmail: "cliente@empresa.com",
        ticketId: 1042,
      }),
    [user],
  );

  // Métricas del cuerpo sobre texto legible (sin contar llaves internas)
  const stats = useMemo(() => computeBodyStats(body), [body]);

  const { isSubmitting, formError, handleSave } = useStudioSave({
    item,
    title,
    body,
    suggestedSubject,
    categoryName,
    selectedCategoryId,
    titleRef,
    bodyEditorRef,
    onSaved,
    requestClose,
  });

  useStudioShortcuts({ isExiting, createCategoryModalOpen, requestClose, handleSave });

  return createPortal(
    <div
      ref={scrimRef}
      inert={isExiting ? true : undefined}
      style={phone ? { top: viewport.top, height: viewport.height || undefined } : undefined}
      className={`fixed inset-0 z-50 flex justify-end bg-ink/45 backdrop-blur-[2px] transition-opacity ${
        isExiting ? "pointer-events-none" : ""
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isExiting && !createCategoryModalOpen) requestClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`plf-touch-fields relative flex h-full flex-col bg-white shadow-[0_4px_32px_rgba(27,27,29,0.22)] transition-all duration-200 ease-out ${
          isMaximized ? "w-full" : "w-full sm:w-[680px] md:w-[740px] lg:w-[820px]"
        } ${isExiting ? "pointer-events-none" : ""}`}
      >
        {/* Cabecera del Drawer */}
        <StudioHeader
          titleId={titleId}
          isEdit={isEdit}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isMaximized={isMaximized}
          onToggleMaximized={() => setIsMaximized((prev) => !prev)}
          onClose={requestClose}
        />

        {/* Cuerpo del Sheet */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {formError && (
            <div className="px-6 pt-3.5 max-sm:px-4">
              <FormErrorNotice message={formError} />
            </div>
          )}

          {activeTab === "compose" ? (
            <StudioComposeTab
              title={title}
              onTitleChange={setTitle}
              titleRef={titleRef}
              autoFocusTitle={!rawInit.cleanTitle}
              categories={dbCategories}
              selectedCategoryId={selectedCategoryId}
              categoryName={categoryName}
              onSelectGeneral={() => {
                setSelectedCategoryId(null);
                setCategoryName("General");
              }}
              onSelectCategory={(cat) => {
                setSelectedCategoryId(cat.id);
                setCategoryName(cat.name);
              }}
              onCreateCategory={() => setCreateCategoryModalOpen(true)}
              suggestedSubject={suggestedSubject}
              onSubjectChange={setSuggestedSubject}
              body={body}
              onBodyChange={setBody}
              stats={stats}
              bodyEditorRef={bodyEditorRef}
            />
          ) : (
            <StudioPreview
              title={title}
              body={body}
              suggestedSubject={suggestedSubject}
              categoryName={categoryName}
              badgeStyle={badgeStyle}
              previewMode={previewMode}
              onPreviewModeChange={setPreviewMode}
              sampleContext={sampleContext}
              onBackToCompose={() => setActiveTab("compose")}
            />
          )}
        </div>

        {/* Pie de Acciones del Estudio */}
        <StudioFooter
          isEdit={isEdit}
          isSubmitting={isSubmitting}
          canSave={!!title.trim() && !!body.trim()}
          onCancel={requestClose}
          onSave={handleSave}
        />
      </div>

      {createCategoryModalOpen && (
        <CategoriaModal
          onClose={() => setCreateCategoryModalOpen(false)}
          onSaved={loadCategories}
        />
      )}
    </div>,
    document.body,
  );
}
