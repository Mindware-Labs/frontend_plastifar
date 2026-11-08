import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "../../../components/shadcn/resizable";
import { InboxListSkeleton, MailReadingPaneSkeleton, Skeleton } from "../../../components/ui/Skeleton";

/** Esqueleto de lista y panel de lectura mientras llega la primera respuesta. */
export function InboxLoadingLayout() {
  return (
    <div className="min-h-0 flex-1">
      <ResizablePanelGroup className="h-full rounded-xl border border-zinc-200/80 bg-white shadow-2xs overflow-hidden">
        <ResizablePanel defaultSize="26%" minSize="20%" maxSize="45%" className="flex flex-col">
          <div className="flex shrink-0 flex-col gap-2.5 px-3.5 pt-3 pb-2.5">
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            <InboxListSkeleton rows={9} />
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle className="bg-zinc-200/80" />
        <ResizablePanel minSize="35%" className="flex flex-col overflow-hidden">
          <MailReadingPaneSkeleton />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
