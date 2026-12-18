"use client";

import { MessageSquare } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { EducationContext, StageEducationContext } from "@/lib/education/treatment-roadmap";
import { useAssistant } from "./assistant-context";
import { Conversation } from "./conversation";

export function InlineAsk({ visit = null, stage, question, suggestions = [] }: {
  visit?: EducationContext;
  stage?: StageEducationContext;
  question: string;
  suggestions?: string[];
}) {
  const { getMessages, send } = useAssistant();
  const context = stage ?? visit;
  const messages = getMessages(context);
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const regionId = useId();
  const open = expanded ?? (context !== null && messages.length > 0);

  return (
    <div className="mt-3">
      <Button
        variant="secondary"
        className="h-auto max-w-full justify-start whitespace-normal px-3 py-2 text-left"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => {
          setExpanded(!open);
          if (!open && messages.length === 0 && !stage) send(context, question);
        }}
      >
        <MessageSquare aria-hidden="true" className="size-4 shrink-0" />
        {open ? "Hide conversation" : messages.length > 0 ? "Resume conversation" : question}
      </Button>
      {suggestions.length > 0 && (
        <ul aria-label="Suggested stage questions" className="mt-3 flex flex-wrap gap-2">
          {suggestions.map(suggestion => (
            <li key={suggestion} className="max-w-full">
              <Button variant="outline" className="h-auto max-w-full whitespace-normal py-2 text-left" disabled={Boolean(messages.at(-1) && !messages.at(-1)?.reply)} onClick={() => {
                setExpanded(true);
                send(context, suggestion);
              }}>
                {suggestion}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div id={regionId} hidden={!open} className="mt-3">
        {open && <Conversation context={context} />}
      </div>
    </div>
  );
}
