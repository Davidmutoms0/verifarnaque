"use client";
import { useEffect, useState } from "react";

export interface PublicConfig {
  reputation: { available: boolean; providerName: string | null; reason?: string };
  ai: { available: boolean; providerName: string | null; reason?: string };
  reports: { available: boolean; reason?: string };
}

export type ConfigState = { status: "loading" } | { status: "ready"; config: PublicConfig } | { status: "error" };

/** Récupère la disponibilité des intégrations (aucune clé n'est jamais renvoyée). */
export function usePublicConfig(): ConfigState {
  const [state, setState] = useState<ConfigState>({ status: "loading" });
  useEffect(() => {
    let cancelled = false;
    fetch("/api/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((config: PublicConfig) => !cancelled && setState({ status: "ready", config }))
      .catch(() => !cancelled && setState({ status: "error" }));
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}
