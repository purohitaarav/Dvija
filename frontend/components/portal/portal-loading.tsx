import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function PortalLoading({ label = "Loading patient portal…" }: { label?: string }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-8 w-44" />
      <Skeleton className="mt-3 mb-8 h-4 w-64 max-w-full" />
      <Card className="space-y-4 p-6">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </Card>
    </div>
  );
}
