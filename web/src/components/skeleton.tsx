import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-lg bg-paper-2", className)} />;
}

export function WorkspaceBootSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1680px] px-4 sm:px-8 lg:px-12 pt-6 pb-12" aria-label="Loading workspace">
      <div className="flex items-center justify-between gap-4 border-b border-line-2 pb-5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-11 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-72 max-w-[60vw]" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px] 2xl:grid-cols-[1fr_420px]">
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-[14px]" />
          <Skeleton className="h-80 w-full rounded-[14px]" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-[14px]" />
          <Skeleton className="h-44 w-full rounded-[14px]" />
        </div>
      </div>
    </div>
  );
}
