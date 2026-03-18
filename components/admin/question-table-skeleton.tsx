import { Skeleton } from "@/components/ui/skeleton";

export function QuestionTableSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-black/10 bg-white shadow-sm">
      <div className="grid gap-4 p-6">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="grid gap-3 md:grid-cols-5">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
