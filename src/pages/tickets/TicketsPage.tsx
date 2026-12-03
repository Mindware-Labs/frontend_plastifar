import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useReceipts } from "../../context/useReceipts";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { useSelectionTransition } from "../../hooks/useSelectionTransition";
import { CreateTicketModal } from "./CreateTicketModal";
import { TicketAppliedFilters } from "./list/TicketAppliedFilters";
import { TicketBulkModals } from "./list/TicketBulkModals";
import { TicketCardGrid } from "./list/TicketCardGrid";
import { TicketListControls } from "./list/TicketListControls";
import { TicketsListHeader } from "./list/TicketsListHeader";
import { TicketStatusTags } from "./list/TicketStatusTags";
import { useCardGridPageTurn } from "./list/useCardGridPageTurn";
import { useOriginTransition } from "./list/useOriginTransition";
import { useTicketBulkActions, type TicketBulkModal } from "./list/useTicketBulkActions";
import { useTicketDepartments } from "./list/useTicketDepartments";
import { useTicketTopics } from "./list/useTicketTopics";
import { useTicketList } from "./list/useTicketList";
import { useTicketListCriteria } from "./list/useTicketListCriteria";
import { useTicketSelection } from "./list/useTicketSelection";
import type { TicketOriginFilter } from "./ticketLegacy";

interface TicketsPageProps {
  origin?: TicketOriginFilter;
}

/** Bandeja de tickets en cuadrícula simétrica 3×3 (9 por vista por defecto). */
export function TicketsPage({ origin = "plastifar" }: TicketsPageProps) {
  const navigate = useNavigate();
  const receipts = useReceipts();
  const { can } = usePermissions();
  // Bajo lg las etiquetas de estado salen de la cabecera; bajo sm la lista pasa a tarjetas compactas y filtros en panel.
  const narrow = useIsMobile(1023);
  const phone = useIsMobile(639);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [bulkModal, setBulkModal] = useState<TicketBulkModal>(null);

  const departments = useTicketDepartments();
  const topics = useTicketTopics();
  const criteria = useTicketListCriteria(origin, departments.options);
  const list = useTicketList(criteria.queryCriteria);
  const visibleIds = list.rows.map((row) => row.id);
  const selection = useTicketSelection(visibleIds, bulkModal !== null);
  // La barra de seleccion entra y sale animada sobre el sitio de los criterios, como en correo.
  const transition = useSelectionTransition(selection.isSelecting, selection.selectedIds.size, selection.pageState);
  const { listMotionKey, listEnterMotion } = useOriginTransition(origin, () => {
    selection.clearSelection();
    // Si se cambia de pestaña porque llega un enlace, mandan sus criterios.
    if (criteria.arriving) return;
    criteria.setFilter("todos");
    criteria.clearLinkOnly();
    if (criteria.linkTopicId !== null) criteria.setTopicId("todos");
  });
  // Un enlace sobre la lista ya montada empieza en la primera página y sin selección.
  const [seenArrivals, setSeenArrivals] = useState(criteria.arrivals);
  if (criteria.arrivals !== seenArrivals) {
    setSeenArrivals(criteria.arrivals);
    selection.clearSelection();
    list.setPage(1);
  }
  const cardsGridRef = useCardGridPageTurn(visibleIds);
  const bulk = useTicketBulkActions({
    bulkModal,
    setBulkModal,
    selectedIds: selection.selectedIds,
    clearSelection: selection.clearSelection,
    refresh: list.refresh,
  });

  const canCreate = can("tickets.create") && origin === "plastifar";
  const enterMotion = listEnterMotion === "forward" ? "animate-plf-side-panel-in" : "animate-plf-side-panel-back";

  const header = (
    <TicketsListHeader
      origin={origin}
      counts={list.counts}
      filter={criteria.filter}
      onSelectFilter={criteria.setFilter}
      showCreate={canCreate && !phone}
      onCreate={() => setCreateModalOpen(true)}
      includeHistory={criteria.includeHistory}
      onExcludeHistory={criteria.excludeHistory}
    />
  );

  const statusTags = narrow && (
    <div className="mb-3">
      <TicketStatusTags
        origin={origin}
        counts={list.counts}
        filter={criteria.filter}
        onSelectFilter={criteria.setFilter}
        touch
      />
    </div>
  );

  const controls = (
    <TicketListControls
      criteria={criteria}
      departmentOptions={departments.options}
      topicOptions={topics.options}
      hasVisibleRows={visibleIds.length > 0}
      pageState={selection.pageState}
      onTogglePage={selection.togglePage}
      onClearSelection={selection.clearSelection}
      transition={transition}
      bulk={bulk}
      phone={phone}
      resultCount={list.data?.total}
      showCreate={canCreate}
      onCreate={() => setCreateModalOpen(true)}
      appliedFilters={
        <TicketAppliedFilters
          criteria={criteria}
          topicOptions={topics.options}
          rowStaffName={list.rows.find((row) => row.assignedStaffId === criteria.staff?.id)?.assignedStaffName}
          phone={phone}
        />
      }
    />
  );

  const grid = (
    <TicketCardGrid
      origin={origin}
      data={list.data}
      rows={list.rows}
      loading={list.listLoading}
      hasError={list.error !== null}
      pageSize={criteria.pageSize}
      compact={phone}
      hasCriteria={criteria.hasCriteria}
      onClearCriteria={criteria.clearCriteria}
      gridRef={cardsGridRef}
      departmentPathById={departments.pathById}
      selectedIds={selection.selectedIds}
      onToggleSelect={selection.toggleSelect}
      onOpen={(id) => navigate(`/tickets/${id}`)}
      onPageChange={list.setPage}
      onPageSizeChange={criteria.setPageSize}
    />
  );

  return (
    <div className="flex h-full flex-col">
      {phone ? (
        <>
          {/* Teléfono: arriba del todo la hamburguesa, la búsqueda y los filtros; el resto se desplaza debajo. */}
          <div className="shrink-0 py-2.5">{controls}</div>
          <div className="-mx-3 min-h-0 flex-1 overflow-y-auto px-3 pb-8">
            {header}
            <div key={listMotionKey} className={enterMotion}>
              {statusTags}
              {grid}
            </div>
          </div>
        </>
      ) : (
        <>
          {header}
          <div key={listMotionKey} className={`min-h-0 flex-1 overflow-y-auto pb-8 ${enterMotion}`}>
            {statusTags}
            {controls}
            {grid}
          </div>
        </>
      )}

      {createModalOpen && (
        <CreateTicketModal
          onClose={() => setCreateModalOpen(false)}
          onCreated={(created) => {
            list.refresh();
            navigate(`/tickets/${created.id}`);
            receipts.done({ action: "crear-ticket", title: "Ticket creado", detail: `${created.code} · ${created.subject}` });
          }}
        />
      )}

      <TicketBulkModals bulk={bulk} selectedCount={selection.selectedIds.size} />
    </div>
  );
}
