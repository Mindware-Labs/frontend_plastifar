import { Package, Tag } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { ticketsApi } from "../../../../api/tickets";
import { SlaPolicyField } from "../../../../components/app/SlaPolicyField";
import { SubmitValidationButton } from "../../../../components/app/SubmitValidationButton";
import { TicketProductsField } from "../../../../components/app/TicketProductsField";
import { Alert } from "../../../../components/ui/Alert";
import { Button } from "../../../../components/ui/Button";
import { SelectField, TextField } from "../../../../components/ui/Field";
import { Modal } from "../../../../components/ui/Modal";
import { Spinner } from "../../../../components/ui/Spinner";
import { useReceipts } from "../../../../context/useReceipts";
import { useSettle } from "../../../../hooks/useSettle";
import { departmentPathOptions } from "../../../../lib/departments";
import { resolveSlaPolicyIdForPriority, sortSlaPolicies } from "../../../../lib/slaPolicyUi";
import { useActiveSlaPolicies } from "../../../../lib/useActiveSlaPolicies";
import { buildValidationItems, focusFormField } from "../../../../lib/validationItems";
import type { DepartmentResponse, TicketCreateOptionsResponse, TicketDetailResponse } from "../../../../types/api";
import { ShortcutHint } from "../../../../components/ui/ShortcutHint";
import { EditTicketFormDivider, EditTicketSectionHeading } from "./editTicketFormParts";

const SUBJECT_MAX_LENGTH = 200;

interface EditableProduct {
  productId: number;
  productCode: string;
  productName: string;
}

interface TicketEditModalProps {
  ticket: TicketDetailResponse;
  /** Catálogos de la última apertura; null si aún no se han cargado. */
  catalogs: TicketCreateOptionsResponse | null;
  /** Debe ser estable entre renders (p. ej. un setter de estado). */
  onCatalogsLoaded: (catalogs: TicketCreateOptionsResponse) => void;
  departmentTree: DepartmentResponse[] | undefined;
  /** Debe ser estable entre renders. */
  reloadDepartmentTree: () => void;
  onClose: () => void;
  refreshTicket: () => Promise<void>;
}

/** Edición de atributos (PUT /api/tickets/{id}): asunto, motivo, departamento y productos. */
export function TicketEditModal({
  ticket,
  catalogs,
  onCatalogsLoaded,
  departmentTree,
  reloadDepartmentTree,
  onClose,
  refreshTicket,
}: TicketEditModalProps) {
  const receipts = useReceipts();
  const [subject, setSubject] = useState(ticket.subject);
  const [topicId, setTopicId] = useState<number | null>(ticket.topicId ?? null);
  const [departmentId, setDepartmentId] = useState<number | null>(ticket.departmentId ?? null);
  const [products, setProducts] = useState<EditableProduct[]>(() =>
    (ticket.products ?? []).map((p) => ({ productId: p.productId, productCode: p.productCode, productName: p.productName })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [settle, triggerSettle] = useSettle();
  const [loadingCatalogs, setLoadingCatalogs] = useState(!catalogs);

  const { policies, loading: policiesLoading } = useActiveSlaPolicies("Ticket");
  const sortedPolicies = useMemo(() => (policies ? sortSlaPolicies(policies) : []), [policies]);
  const initialPolicyId = useMemo(
    () => (sortedPolicies.length === 0 ? "" : resolveSlaPolicyIdForPriority(sortedPolicies, ticket.priority)),
    [ticket.priority, sortedPolicies],
  );

  // Si falla el árbol, las opciones del departamento salen solo con su nombre.
  const missingTree = !departmentTree;
  useEffect(() => {
    if (missingTree) reloadDepartmentTree();
  }, [missingTree, reloadDepartmentTree]);

  // Sin catálogos el formulario sigue abierto con los valores actuales.
  const missingCatalogs = !catalogs;
  useEffect(() => {
    if (!missingCatalogs) return;
    ticketsApi
      .createOptions()
      .then(onCatalogsLoaded)
      .catch(() => undefined)
      .finally(() => setLoadingCatalogs(false));
  }, [missingCatalogs, onCatalogsLoaded]);

  const submit = async () => {
    if (!subject.trim()) {
      setError("El asunto es obligatorio");
      triggerSettle();
      return;
    }
    try {
      setSaving(true);
      setError(null);
      await ticketsApi.update(ticket.id, {
        subject: subject.trim(),
        topicId,
        departmentId,
        productIds: products.map((p) => p.productId),
      });
      onClose();
      await refreshTicket();
      receipts.done({ action: "editar-ticket", title: "Clasificación actualizada", detail: ticket.number });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar");
      triggerSettle();
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void submit();
    }
  };

  const clearError = () => {
    if (error) setError(null);
  };

  return (
    <Modal
      settle={settle}
      eyebrow={ticket.number}
      title="Editar clasificación y detalles"
      maxWidth="max-w-xl"
      onClose={() => {
        if (!saving) onClose();
      }}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <ShortcutHint action="para guardar" />
          <div className="ml-auto flex items-center gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={saving} onClick={onClose}>
              Cancelar
            </Button>
            <SubmitValidationButton
              formId="edit-ticket-form"
              ready={subject.trim().length > 0}
              busy={saving}
              missingItems={buildValidationItems([
                { id: "edit-subject", label: "Falta el asunto del ticket", short: "el asunto", valid: subject.trim().length > 0 },
              ])}
              onFocusField={focusFormField}
              tone={error ? "ink" : "primary"}
              toneLabel={error}
              hintText="Para guardar la clasificación, completa lo siguiente:"
            >
              Guardar cambios
            </SubmitValidationButton>
          </div>
        </div>
      }
    >
      <form id="edit-ticket-form" onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="flex flex-col gap-4 text-left">
        {loadingCatalogs ? (
          <div className="flex justify-center py-10">
            <Spinner size="sm" label="Cargando catálogos…" />
          </div>
        ) : (
          <>
            {error && (
              <Alert variant="error" className="text-[12px]">
                {error}
              </Alert>
            )}

            <EditTicketFormDivider title="Asunto" />

            <TextField
              id="edit-subject"
              label="Asunto del ticket"
              size="sm"
              required
              maxLength={SUBJECT_MAX_LENGTH}
              value={subject}
              onChange={(event) => {
                setSubject(event.target.value);
                clearError();
              }}
              state={error && !subject.trim() ? "error" : "idle"}
              placeholder="Ej.: Reclamación por lote defectuoso en empaque…"
              hint={
                <span className="tabular-nums">
                  {subject.length}/{SUBJECT_MAX_LENGTH}
                </span>
              }
            />

            <EditTicketFormDivider title="Clasificación" />

            <div className="flex flex-col gap-3.5">
              <EditTicketSectionHeading icon={Tag} title="Motivo y departamento" />

              <div className="flex flex-col gap-2.5">
                <SelectField
                  id="edit-topic"
                  label="Motivo del ticket"
                  size="sm"
                  searchable
                  value={topicId !== null ? String(topicId) : ""}
                  onChange={(value) => {
                    const nextId = value ? Number(value) : null;
                    setTopicId(nextId);
                    clearError();
                    const topic = nextId ? catalogs?.topics.find((t) => t.id === nextId) : undefined;
                    if (topic?.defaultDepartmentId) setDepartmentId(topic.defaultDepartmentId);
                  }}
                  placeholder="Aún sin motivo"
                  options={[
                    { value: "", label: "Aún sin motivo" },
                    ...(catalogs?.topics ?? []).map((t) => ({ value: String(t.id), label: t.name })),
                  ]}
                />
                <SelectField
                  id="edit-dept"
                  label="Departamento"
                  size="sm"
                  searchable
                  wrapValue
                  value={departmentId !== null ? String(departmentId) : ""}
                  onChange={(value) => {
                    setDepartmentId(value ? Number(value) : null);
                    clearError();
                  }}
                  placeholder="Aún sin departamento"
                  options={[
                    { value: "", label: "Aún sin departamento" },
                    ...departmentPathOptions(catalogs?.departments ?? [], departmentTree),
                  ]}
                />
              </div>
            </div>

            <EditTicketFormDivider title="Productos" />

            <div className="flex flex-col gap-3">
              <EditTicketSectionHeading icon={Package} title="Productos relacionados" />
              <TicketProductsField
                value={products}
                onChange={(rows) => {
                  setProducts(rows);
                  clearError();
                }}
              />
            </div>

            <SlaPolicyField
              embeddedSection
              sectionBorder
              readOnly
              policies={sortedPolicies}
              loading={policiesLoading}
              value={initialPolicyId}
              onChange={() => {}}
              fieldLabel="Compromiso SLA inicial"
              readOnlyHint="Quedó fijado al abrir el ticket; no se cambia al editar la clasificación."
            />
          </>
        )}
      </form>
    </Modal>
  );
}
