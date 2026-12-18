import type { ReactNode } from "react";

export function PageHeader({ title, description, aside }: {
  title: string;
  description: string;
  aside?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-start justify-between gap-4 sm:mb-8">
      <div>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-[2rem]">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>
      </div>
      {aside}
    </header>
  );
}
