import { Users } from "lucide-react";
import { Avatar } from "../../../../components/ui/Avatar";
import { DetailCard } from "../../../../components/ui/DetailCard";
import type { TicketDetailResponse } from "../../../../types/api";

export function TicketWatchersCard({ watchers }: { watchers: TicketDetailResponse["watchers"] }) {
  return (
    <DetailCard icon={Users} title={`Observadores (${watchers.length})`}>
      <div className="p-4 flex flex-wrap gap-2">
        {watchers.map((watcher) => (
          <div
            key={watcher.id}
            className="inline-flex h-7 items-center gap-2 rounded-md border border-zinc-200 bg-white pl-1.5 pr-2.5 text-[12px] text-zinc-800 shadow-2xs"
            title={`${watcher.staffName} (${watcher.staffEmail})`}
          >
            <Avatar name={watcher.staffName} seed={watcher.id} size={18} />
            <span className="font-medium">{watcher.staffName}</span>
          </div>
        ))}
      </div>
    </DetailCard>
  );
}
