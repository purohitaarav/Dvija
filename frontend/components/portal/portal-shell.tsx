"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, MessageSquare, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { GlobalAssistant } from "@/components/education/conversation";
import { useAssistant } from "@/components/education/assistant-context";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { careLinks, portalLinks, primaryLinks, resourceLinks, secondaryLinks, settingsLink, type PortalLink } from "./navigation";
import { Notifications } from "./notifications";
import { ProfileMenu } from "./profile-menu";

function NavigationLink({ item, active, collapsed = false, mobile = false, ...props }: {
  item: PortalLink;
  active: boolean;
  collapsed?: boolean;
  mobile?: boolean;
} & Omit<ComponentProps<typeof Link>, "href" | "children">) {
  const { href, label, icon: Icon } = item;

  return (
    <Link
      {...props}
      href={href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={cn(
        "flex items-center rounded-lg font-medium motion-safe:transition-colors",
        mobile ? "min-h-12 flex-col justify-center gap-1 px-1 text-[11px]" : "min-h-11 gap-3 px-3 text-sm",
        collapsed && "justify-center px-2",
        active ? "bg-primary-soft font-semibold text-primary-text" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon aria-hidden="true" className="size-[18px] shrink-0" />
      <span className={collapsed ? "sr-only" : undefined}>{label}</span>
    </Link>
  );
}

export function PortalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { openGlobal } = useAssistant();
  const current = portalLinks.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  const [collapsed, setCollapsed] = useState(false);
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const moreActive = secondaryLinks.some(({ href }) => href === current?.href);

  return (
    <div className="flex min-h-dvh">
      <a
        href="#portal-content"
        className="sr-only z-50 rounded-lg bg-card px-4 py-3 font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-card md:flex",
        collapsed ? "w-[72px]" : "w-62",
      )}>
        <div className={cn("flex h-17 shrink-0 items-center border-b", collapsed ? "justify-center px-2" : "px-6")}>
          <Logo className={collapsed ? "text-[23px]" : undefined} />
        </div>
        <nav id="portal-sidebar" aria-label="Patient navigation" className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto py-5", collapsed ? "px-3" : "px-4")}>
          {[
            { title: "Care", items: careLinks },
            { title: "Resources", items: resourceLinks },
          ].map(({ title, items }) => (
            <div key={title} className="mb-6 space-y-1" role="group" aria-label={title}>
              <p aria-hidden="true" className={cn("mb-2 px-3 text-xs font-medium text-muted-foreground", collapsed && "hidden")}>{title}</p>
              {items.map((item) => (
                <NavigationLink key={item.href} item={item} active={item.href === current?.href} collapsed={collapsed} />
              ))}
            </div>
          ))}
          <div className="mt-auto border-t pt-3">
            <NavigationLink item={settingsLink} active={settingsLink.href === pathname} collapsed={collapsed} />
          </div>
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b bg-card px-4 sm:px-6 md:h-17">
          <div className="flex min-w-0 items-center gap-3">
            <Logo className="md:hidden" />
            <Button
              variant="ghost"
              icon
              className="hidden md:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-controls="portal-sidebar"
              aria-expanded={!collapsed}
              onClick={() => setCollapsed((previous) => !previous)}
            >
              <CollapseIcon aria-hidden="true" className="size-5" />
            </Button>
            <span className="hidden truncate text-sm font-medium md:block">{current?.label ?? "Patient portal"}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Button id="ask-dvija-shortcut" variant="secondary" aria-label="Ask Dvija" className="px-3" onClick={openGlobal}>
              <MessageSquare aria-hidden="true" className="size-4" />
              <span className="sm:hidden">Ask</span><span className="hidden sm:inline">Ask Dvija</span>
            </Button>
            <Notifications />
            <div aria-hidden="true" className="mx-1 h-6 border-l" />
            <ProfileMenu />
          </div>
        </header>

        <main id="portal-content" tabIndex={-1} className="mx-auto w-full max-w-300 scroll-mt-20 px-4 pt-7 pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none sm:px-7 sm:pt-9 md:pb-12 xl:px-10">
          {children}
        </main>
      </div>

      <GlobalAssistant />

      <nav aria-label="Mobile patient navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-1 border-t bg-card px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden">
        {primaryLinks.map((item) => (
          <NavigationLink key={item.href} item={item} active={item.href === current?.href} mobile />
        ))}
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-medium",
                moreActive ? "bg-primary-soft font-semibold text-primary-text" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Ellipsis aria-hidden="true" className="size-[18px]" />
              More
              {moreActive && <span className="sr-only"> (contains current page)</span>}
            </button>
          </DialogTrigger>
          <DialogContent className="inset-x-0 top-auto bottom-0 w-full max-w-none translate-none rounded-b-none p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <DialogTitle>More</DialogTitle>
            <DialogDescription className="sr-only">More patient portal pages</DialogDescription>
            <nav aria-label="More patient pages" className="mt-4 space-y-1">
              {secondaryLinks.map((item) => (
                <DialogClose asChild key={item.href}>
                  <NavigationLink item={item} active={item.href === current?.href} />
                </DialogClose>
              ))}
            </nav>
          </DialogContent>
        </Dialog>
      </nav>
    </div>
  );
}
