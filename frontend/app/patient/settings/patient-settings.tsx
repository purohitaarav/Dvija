"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { PageHeader } from "@/components/portal/page-header";
import { PortalSection } from "@/components/portal/portal-section";
import { RequestState } from "@/components/portal/request-state";
import { themes } from "@/components/portal/theme-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import type { PatientProfile } from "@/lib/patient-api-types";
import { formatDate } from "@/lib/portal-format";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

function Appearance() {
  const mounted = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const { theme, setTheme } = useTheme();

  return (
    <PortalSection title="Appearance">
      <p className="mb-3 text-sm text-muted-foreground">Your theme is saved in this browser. System follows your device’s appearance.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Color theme">
        {themes.map(({ value, label, icon: Icon }) => {
          const selected = mounted && theme === value;
          return (
            <Button key={value} variant={selected ? "primary" : "outline"} aria-pressed={selected} onClick={() => setTheme(value)}>
              <Icon aria-hidden="true" className="size-4" />{label}
            </Button>
          );
        })}
      </div>
    </PortalSection>
  );
}

function ProfileDetails({ profile }: { profile: PatientProfile }) {
  const { patient, age_years, practice, providers } = profile;
  const provider = providers.find(({ id }) => id === patient.primary_provider_id);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <PortalSection title="Patient profile">
        <dl className="grid gap-3 text-sm">
          <div><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{patient.first_name} {patient.last_name}</dd></div>
          <div><dt className="text-muted-foreground">Date of birth</dt><dd>{formatDate(patient.date_of_birth)} · {age_years} years old</dd></div>
          <div><dt className="text-muted-foreground">Email</dt><dd className="break-all">{patient.email ?? "Not on file"}</dd></div>
        </dl>
      </PortalSection>
      <PortalSection title="Connected practice">
        <p className="text-sm font-medium">{practice.name}</p>
        <p className="mt-1 text-sm text-muted-foreground">{practice.city}, {practice.region}</p>
        {provider && (
          <p className="mt-3 text-sm"><span className="text-muted-foreground">Primary provider</span><br />{provider.name}</p>
        )}
      </PortalSection>
    </div>
  );
}

export function PatientSettings() {
  const { state, retry } = useApiResource("/api/patient/profile");

  return (
    <>
      <PageHeader title="Settings" description="View your profile and choose how the portal appears." />
      <div className="grid gap-5">
        {state.status === "success" ? <ProfileDetails profile={state.data} /> : <RequestState failed={state.status === "error"} label="patient profile" retry={retry} />}
        <Appearance />
        <PortalSection title="Notification preferences">
          <Badge>Demonstration only</Badge>
          <p className="mt-2 mb-3 text-sm text-muted-foreground">These controls reset when you leave this page. They won’t send messages or update your profile.</p>
          <fieldset>
            <legend className="sr-only">Demo notification preferences</legend>
            {["Appointment reminders", "Treatment updates", "New documents"].map((name, index) => (
              <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 py-2 text-sm" key={name}>
                <input type="checkbox" defaultChecked={index < 2} className="size-4 accent-primary" />
                {name}
              </label>
            ))}
          </fieldset>
        </PortalSection>
      </div>
    </>
  );
}
