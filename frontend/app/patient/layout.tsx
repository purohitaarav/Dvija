import type { ReactNode } from "react";
import { AssistantProvider } from "@/components/education/assistant-context";
import { SchedulingProvider } from "@/components/scheduling/appointment-scheduling";
import { PortalShell } from "@/components/portal/portal-shell";

export default function PatientLayout({ children }: { children: ReactNode }) {
  return <AssistantProvider><SchedulingProvider><PortalShell>{children}</PortalShell></SchedulingProvider></AssistantProvider>;
}
