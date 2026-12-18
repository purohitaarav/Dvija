"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { appointmentRevision } from "@/lib/appointment-updates";
import { loadEducationRecords, mockEducationReply, type EducationReply } from "@/lib/education/mock-assistant";
import type { EducationContext } from "@/lib/education/treatment-roadmap";

type Message = { id: number; question: string; reply?: EducationReply };
type Thread = { messages: Message[] };
type AssistantState = {
  globalOpen: boolean;
  openGlobal: () => void;
  closeGlobal: () => void;
  getMessages: (context: EducationContext) => Message[];
  send: (context: EducationContext, question: string) => void;
  reset: (context: EducationContext) => void;
};

const AssistantContext = createContext<AssistantState | null>(null);
function threadKey(context: EducationContext) {
  if (!context) return "patient";
  if (!("kind" in context)) return `visit:${context.id}`;
  return context.kind === "scheduling" ? `scheduling:${context.appointmentId}` : `stage:${context.planId}:${context.stageId}`;
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [threads, setThreads] = useState<Record<string, Thread>>({});
  const [globalOpen, setGlobalOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const nextId = useRef(0);
  const pending = useRef(new Map<string, number>());
  const records = useRef<{ revision: number; request: ReturnType<typeof loadEducationRecords> } | null>(null);
  const aborter = useRef<AbortController | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const scheduled = timers.current;
    const turns = pending.current;
    return () => {
      aborter.current?.abort();
      scheduled.forEach(clearTimeout);
      scheduled.clear();
      turns.clear();
    };
  }, []);

  function submit(context: EducationContext, input: string) {
    const question = input.trim().slice(0, 500);
    const key = threadKey(context);
    if (!question || pending.current.has(key)) return;

    const id = nextId.current++;
    const previous = threads[key]?.messages.at(-1)?.reply?.topic;
    pending.current.set(key, id);
    setThreads(current => ({
      ...current,
      [key]: { messages: [...(current[key]?.messages ?? []), { id, question }] },
    }));

    const revision = appointmentRevision();
    if (records.current?.revision !== revision) {
      const controller = new AbortController();
      aborter.current = controller;
      const request = loadEducationRecords(controller.signal).catch(error => {
        if (records.current?.request === request) records.current = null;
        throw error;
      });
      records.current = { revision, request };
    }

    function finish(reply: EducationReply) {
      if (pending.current.get(key) !== id) return;
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        if (pending.current.get(key) !== id) return;
        pending.current.delete(key);
        setThreads(current => ({
          ...current,
          [key]: { messages: current[key].messages.map(message => message.id === id ? { ...message, reply } : message) },
        }));
      }, 420);
      timers.current.add(timer);
    }

    void records.current.request
      .then(data => finish(mockEducationReply(question, data, context, previous)))
      .catch(() => finish({ note: "I couldn’t load the care records. Try asking again when the patient API is available.", followUps: [question] }));
  }

  function openGlobal() {
    if (document.activeElement instanceof HTMLElement) opener.current = document.activeElement;
    setGlobalOpen(true);
  }

  function closeGlobal() {
    const trigger = opener.current;
    setGlobalOpen(false);
    requestAnimationFrame(() => {
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    });
  }

  function reset(context: EducationContext) {
    const key = threadKey(context);
    pending.current.delete(key);
    setThreads(current => ({ ...current, [key]: { messages: [] } }));
  }

  return (
    <AssistantContext.Provider value={{
      globalOpen, openGlobal, closeGlobal,
      getMessages: context => threads[threadKey(context)]?.messages ?? [],
      send: submit, reset,
    }}>
      {children}
    </AssistantContext.Provider>
  );
}

export function useAssistant() {
  const context = useContext(AssistantContext);
  if (!context) throw new Error("Ask Dvija requires the portal assistant provider");
  return context;
}
