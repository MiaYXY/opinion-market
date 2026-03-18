import { Skeleton } from "@/components/ui/skeleton";

export function MarketGridSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm"
        >
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-4 h-8 w-4/5" />
          <Skeleton className="mt-6 h-3 w-full" />
          <div className="mt-4 flex justify-between gap-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}
