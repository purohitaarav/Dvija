"use client";

import Link from "next/link";
import { ChevronDown, Settings, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useApiResource } from "@/hooks/use-api-resource";
import { ThemeSelector } from "./theme-selector";

export function ProfileMenu() {
  const { state } = useApiResource("/api/patient/profile");
  const patient = state.status === "success" ? state.data.patient : null;
  const name = patient ? `${patient.first_name} ${patient.last_name}` : null;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" aria-label={name ? `${name}, patient profile` : "Patient profile"} className="gap-2.5 px-1.5 sm:px-2">
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border bg-muted text-muted-foreground">
            <UserRound aria-hidden="true" className="size-4" />
          </span>
          {name && <span className="hidden text-foreground sm:inline">{name}</span>}
          <ChevronDown aria-hidden="true" className="hidden size-4 sm:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel className="py-2.5">
          {name && <span className="block text-sm text-foreground">{name}</span>}
          <span className="mt-0.5 block">Patient profile</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/patient/settings">
            <Settings aria-hidden="true" className="size-4 text-muted-foreground" />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <ThemeSelector />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
