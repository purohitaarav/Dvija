import { CalendarDays, FolderOpen, Images, LayoutGrid, Route, Settings, Wallet } from "lucide-react";

export const careLinks = [
  { href: "/patient/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/patient/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/patient/journey", label: "My Journey", icon: Route },
  { href: "/patient/gallery", label: "Progress Gallery", icon: Images },
];

export const resourceLinks = [
  { href: "/patient/finances", label: "Finances", icon: Wallet },
  { href: "/patient/documents", label: "Documents", icon: FolderOpen },
];

export const settingsLink = { href: "/patient/settings", label: "Settings", icon: Settings };
export const primaryLinks = careLinks.slice(0, 3);
export const secondaryLinks = [...careLinks.slice(3), ...resourceLinks, settingsLink];
export const portalLinks = [...careLinks, ...resourceLinks, settingsLink];

export type PortalLink = (typeof portalLinks)[number];
