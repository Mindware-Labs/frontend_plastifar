import { Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { ticketTopicsApi } from "../../../api/ticketTopics";
import type { TicketTopicResponse } from "../../../types/api";
import type { TicketFilterOption } from "../TicketFilterDropdown";

const PAGE_SIZE = 100;

/** Catálogo completo de motivos (el servidor pagina de a 100) como opciones del filtro. */
export function useTicketTopics() {
  const [topics, setTopics] = useState<TicketTopicResponse[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const all: TicketTopicResponse[] = [];
      for (let page = 1; ; page++) {
        const res = await ticketTopicsApi.list({ page, pageSize: PAGE_SIZE, status: "todos" });
        all.push(...res.items);
        if (page >= res.totalPages) break;
      }
      if (!cancelled) setTopics(all);
    })().catch(() => {
      if (!cancelled) setTopics([]);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const options: TicketFilterOption[] = [
    { value: "todos", label: "Todos los motivos", icon: <Tag className="h-4 w-4 text-zinc-500" /> },
    ...[...topics]
      .sort((a, b) => a.name.localeCompare(b.name, "es"))
      .map((topic) => ({
        value: String(topic.id),
        label: topic.name,
        hint: topic.defaultDepartmentName ?? undefined,
        icon: <Tag className="h-4 w-4 text-zinc-500" />,
      })),
  ];

  return { options };
}
