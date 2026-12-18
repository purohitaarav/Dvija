"use client";

import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function Notifications() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button icon variant="ghost" aria-label="Notifications">
          <Bell aria-hidden="true" className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Notifications</DialogTitle>
        <DialogDescription>No notifications in this preview.</DialogDescription>
      </DialogContent>
    </Dialog>
  );
}
