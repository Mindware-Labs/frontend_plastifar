import { UserCheck } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ListPanel } from "../../components/ui/ListPanel";
import { SearchInput } from "../../components/ui/SearchInput";
import { SegmentedFilter } from "../../components/ui/SegmentedFilter";
import { ServerPagination } from "../../components/ui/ServerPagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useIsMobile } from "../../hooks/useIsMobile";
import { fromAssignmentsState } from "../tickets/ticketLegacy";
import { AssignmentCard } from "./list/AssignmentCard";
import { emptyTitle, STATE_CHIPS, VIEW_NOUNS, VIEW_TABS } from "./list/assignmentListModel";
import { AssignmentTable } from "./list/AssignmentTable";
import { useAssignmentDirectory } from "./list/useAssignmentDirectory";

const EMPTY_DESCRIPTION = "Cuando alguien te asigne un ticket o una tarea, aparecerá aquí y te llegará una notificación.";
const NO_MATCH = "Nada de lo asignado coincide con esta búsqueda.";
const SEARCH_PLACEHOLDER = "Buscar por número, asunto, tarea o cliente…";
// En teléfono no hay selección múltiple: la fila de controles solo busca.
const NO_SELECTION = { count: 0, pageState: false, busy: false, onTogglePage: () => {}, onClear: () => {}, actions: [] };

/**
 * Lo que tengo a mi cargo en tickets de cualquier departamento: tickets donde soy responsable y tareas de ticket.
 * Los tickets siguen organizados por departamento en Tickets; aquí solo se juntan los asignados a mí.
 */
export function AssignmentsPage() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  // La ficha recibe la vista exacta (pestaña, filtro y página) para que su flecha de volver regrese aquí.
  const ticketState = fromAssignmentsState(`${pathname}${search}`);
  const phone = useIsMobile(639);
  const directory = useAssignmentDirectory();
  const { view, state, rows, data, error, listLoading, counts } = directory;
  const done = state === "terminadas";
  const { noun, singular } = VIEW_NOUNS[view];

  const tags = counts
    ? STATE_CHIPS.map((chip) => {
        const count = counts[chip.countKey];
        return {
          key: chip.key,
          label: count === 1 ? chip.singular : chip.plural,
          count,
          tone: chip.tone,
          dot: true,
          title: chip.title,
        };
      })
    : null;

  // En teléfono las etiquetas salen de la cabecera y bajan, altas para el dedo, sobre la lista.
  const summary = (
    <StatusTagSummary
      tags={tags}
      active={state}
      onSelect={directory.selectState}
      loadingLabel="Cargando tus asignaciones…"
      touch={phone}
    />
  );
  const header = <ModuleHeader title="Asignaciones" summary={phone ? undefined : summary} />;
  const tabs = (
    <SegmentedFilter
      aria-label="Tipo de asignación"
      value={view}
      onChange={directory.setView}
      fullWidth={phone}
      items={VIEW_TABS.map((tab) => ({ key: tab.key, label: tab.label, count: counts?.[tab.countKey] }))}
    />
  );
  const notices = error && (
    <ErrorRetry className="mb-3" onRetry={directory.refresh}>
      {error}
    </ErrorRetry>
  );

  if (phone) {
    return (
      <PhoneListShell
        controls={
          <PhoneListControls
            search={directory.search}
            onSearch={directory.setSearch}
            placeholder="Buscar asignaciones…"
            selection={NO_SELECTION}
          />
        }
        header={header}
        summary={
          <div className="space-y-2.5">
            {summary}
            {tabs}
          </div>
        }
        notices={notices}
      >
        <PhoneCardList
          rows={rows.map((item) => ({ ...item, id: item.kind === "ticket" ? item.id : -item.id, item }))}
          data={data}
          loading={listLoading}
          hasError={error !== null}
          pageSize={directory.pageSize}
          skeletonLabel="Cargando tus asignaciones"
          hasCriteria={directory.searching}
          onClearCriteria={() => directory.setSearch("")}
          empty={{
            icon: UserCheck,
            filteredTitle: NO_MATCH,
            emptyTitle: emptyTitle(view, state),
            emptyDescription: EMPTY_DESCRIPTION,
          }}
          noun={noun}
          nounSingular={singular}
          onPageChange={directory.setPage}
          onPageSizeChange={directory.setPageSize}
          renderCard={(row) => <AssignmentCard key={row.id} item={row.item} done={done} linkState={ticketState} />}
        />
      </PhoneListShell>
    );
  }

  return (
    <>
      {header}
      {notices}

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <ListPanel
          toolbar={
            <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
              {tabs}
              <SearchInput
                value={directory.search}
                onChange={directory.setSearch}
                placeholder={SEARCH_PLACEHOLDER}
                className="w-full sm:w-[320px]"
              />
            </div>
          }
          footer={
            <ServerPagination
              data={data}
              loading={listLoading}
              onPageChange={directory.setPage}
              onPageSizeChange={directory.setPageSize}
              noun={noun}
              nounSingular={singular}
            />
          }
        >
          {listLoading ? (
            error === null && <TableSkeleton rows={directory.pageSize} columns={6} />
          ) : rows.length === 0 ? (
            <ListEmptyState
              icon={UserCheck}
              isFiltered={directory.searching}
              filteredTitle={NO_MATCH}
              onClearFilters={() => directory.setSearch("")}
              emptyTitle={emptyTitle(view, state)}
              emptyDescription={state === "pendientes" ? EMPTY_DESCRIPTION : undefined}
            />
          ) : (
            <AssignmentTable
              rows={rows}
              view={view}
              done={done}
              dir={directory.dir}
              onToggleDir={directory.toggleDir}
              linkState={ticketState}
              onOpen={(path) => navigate(path, { state: ticketState })}
            />
          )}
        </ListPanel>
      </div>
    </>
  );
}
