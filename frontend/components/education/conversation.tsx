"use client";

import { ArrowUp, MessageSquare } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { overviewQuestions } from "@/lib/education/mock-assistant";
import type { EducationContext } from "@/lib/education/treatment-roadmap";
import { useAssistant } from "./assistant-context";
import { RecordReferences } from "./record-references";

export function Conversation({ context = null, inDialog = false }: {
  context?: EducationContext;
  inDialog?: boolean;
}) {
  const { getMessages, send, reset, closeGlobal } = useAssistant();
  const messages = getMessages(context);
  const last = messages.at(-1);
  const pending = Boolean(last && !last.reply);
  const [draft, setDraft] = useState("");
  const [compose, setCompose] = useState(false);
  const composer = useRef<HTMLInputElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const inputId = useId();

  useEffect(() => {
    if (compose) composer.current?.focus({ preventScroll: true });
  }, [compose]);

  useEffect(() => {
    const container = history.current;
    if (inDialog && container) container.scrollTop = container.scrollHeight;
  }, [last, inDialog]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || pending) return;
    send(context, draft);
    setDraft("");
  }

  const suggestions = last?.reply?.followUps ?? (!last && inDialog ? overviewQuestions.slice(0, 3) : []);
  return (
    <div className={inDialog ? "flex min-h-0 flex-1 flex-col" : "rounded-xl border bg-background p-4 sm:p-5"}>
      <div ref={history} className={inDialog ? "min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5" : ""}>
        <div className={inDialog ? "mx-auto max-w-2xl" : ""}>
          {!inDialog && <Badge variant="info">Simulated AI education</Badge>}
          {messages.length > 0 && (
            <div role="log" aria-label="Conversation" className="mt-3">
              <ol className="space-y-4">
                {messages.map(({ id, question, reply }) => (
                  <li key={id} className="space-y-2">
                    <p className="text-sm font-semibold break-words"><span className="sr-only">You asked: </span>{question}</p>
                    {reply && (
                      <div className="space-y-3 rounded-lg border bg-card p-3 text-sm leading-relaxed sm:p-4">
                        {reply.record && <div><p className="mb-1 text-xs font-semibold text-primary-text">From your records</p><p>{reply.record}</p></div>}
                        {reply.general && <div><p className="mb-1 text-xs font-semibold text-primary-text">General education</p><p>{reply.general}</p></div>}
                        {reply.note && <p className="text-muted-foreground">{reply.note}</p>}
                        <RecordReferences items={reply.references ?? []} onNavigate={inDialog ? closeGlobal : undefined} />
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {pending && <p role="status" className="mt-3 text-sm text-muted-foreground">Preparing a simulated response…</p>}
          {suggestions.length > 0 && (
            <ul aria-label={last ? "Follow-up questions" : "Suggested questions"} className="mt-3 flex flex-wrap gap-2">
              {suggestions.slice(0, 2).map(question => (
                <li key={question} className="max-w-full">
                  <Button variant="outline" className="h-auto max-w-full justify-start whitespace-normal px-3 py-2 text-left" onClick={() => send(context, question)}>
                    {question}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <footer className={inDialog ? "border-t px-4 pt-3 pb-3 sm:px-5" : "mt-3"}>
        <div className={inDialog ? "mx-auto max-w-2xl" : ""}>
          {inDialog || compose ? (
            <form onSubmit={submit} className="flex items-center gap-2">
              <label htmlFor={inputId} className="sr-only">Message Ask Dvija</label>
              <Input id={inputId} ref={composer} value={draft} onChange={event => setDraft(event.target.value)} maxLength={500} placeholder={last ? "Ask a follow-up" : "Ask about your care"} autoComplete="off" />
              <Button type="submit" icon aria-label="Send message" disabled={!draft.trim() || pending}><ArrowUp aria-hidden="true" className="size-5" /></Button>
            </form>
          ) : (
            <Button variant="ghost" onClick={() => setCompose(true)}><MessageSquare aria-hidden="true" className="size-4" />{last ? "Continue asking" : "Ask your own question"}</Button>
          )}
          {inDialog && (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
              <p className="text-xs text-muted-foreground">Your dental practice makes decisions about your care.</p>
              {messages.length > 0 && <Button variant="ghost" onClick={() => { reset(context); setDraft(""); composer.current?.focus(); }}>New conversation</Button>}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}

export function GlobalAssistant() {
  const { globalOpen, closeGlobal } = useAssistant();

  if (!globalOpen) return null;

  return (
    <Dialog open onOpenChange={open => { if (!open) closeGlobal(); }}>
      <DialogContent
        aria-labelledby="ask-dvija-title"
        closeLabel="Close Ask Dvija"
        className="flex h-[36rem] max-w-3xl flex-col gap-0 overflow-hidden p-0"
        onOpenAutoFocus={event => { event.preventDefault(); document.getElementById("ask-dvija-title")?.focus(); }}
        onCloseAutoFocus={event => event.preventDefault()}
      >
        <header className="border-b px-4 py-4 pr-14 sm:pl-5">
          <div className="mx-auto max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle id="ask-dvija-title" tabIndex={-1} className="pr-0">Ask Dvija</DialogTitle>
              <Badge variant="info">AI simulation</Badge>
            </div>
            <DialogDescription className="mt-1">Using your treatment history</DialogDescription>
          </div>
        </header>
        <Conversation inDialog />
      </DialogContent>
    </Dialog>
  );
}
