import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PortalLoading } from "./portal-loading";

export function RequestState({ failed, label, retry }: {
  failed: boolean;
  label: string;
  retry: () => void;
}) {
  if (!failed) return <PortalLoading label={`Loading ${label}…`} />;

  return (
    <Card className="p-5 sm:p-6">
      <p role="alert" className="text-sm font-medium">We couldn’t load {label}.</p>
      <Button variant="outline" className="mt-4" onClick={retry}>Try again</Button>
    </Card>
  );
}
