"use client";

import { useEffect } from "react";

export function useLinkedSection(ready: boolean) {
  useEffect(() => {
    if (!ready || !window.location.hash) return;

    const section = document.getElementById(window.location.hash.slice(1));
    section?.scrollIntoView({ block: "start" });
  }, [ready]);
}
