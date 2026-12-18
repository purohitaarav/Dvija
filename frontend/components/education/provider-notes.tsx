"use client";

import { useId, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { noteSegments } from "@/lib/education/glossary";

export function ProviderNotes({ notes }: { notes: string | null }) {
  if (!notes) return <p className="text-sm text-muted-foreground">No provider note has been shared for this visit.</p>;
  return <><Badge>Provider-authored</Badge><GlossaryText text={notes} /></>;
}

export function GlossaryText({ text }: { text: string }) {
  const definitionId = useId();
  const [selected, setSelected] = useState<number | null>(null);

  const segments = noteSegments(text);
  const current = segments.find(segment => segment.index === selected);

  return (
    <>
      <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">
        {segments.map(({ text, index, definition }) => definition ? (
          <button
            key={index}
            type="button"
            aria-expanded={selected === index}
            aria-controls={definitionId}
            className="min-h-6 rounded-sm font-medium text-secondary underline decoration-dotted underline-offset-4"
            onClick={() => setSelected(selected === index ? null : index)}
            onKeyDown={event => { if (event.key === "Escape") setSelected(null); }}
          >
            {text}
          </button>
        ) : <span key={index}>{text}</span>)}
      </p>
      <div id={definitionId} role="status">
        {current?.definition && (
          <div className="mt-3 rounded-lg bg-secondary-soft p-3 text-sm leading-relaxed">
            <p className="mb-1 text-xs font-semibold text-secondary">General education</p>
            <p><strong>{current.text}</strong> · {current.definition}</p>
          </div>
        )}
      </div>
    </>
  );
}
