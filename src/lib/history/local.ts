"use client";
/**
 * Historique LOCAL et FACULTATIF (navigateur uniquement, localStorage).
 * - désactivé par défaut ; activé seulement par un choix explicite ;
 * - n'enregistre jamais le contenu original du message, seulement un résumé
 *   (type, verdict, confiance, titres des indices, domaine) ;
 * - effaçable à tout moment ; la désactivation efface tout.
 */
import type { AnalysisResult } from "@/lib/analysis/types";

const ENABLED_KEY = "va.history.enabled";
const ITEMS_KEY = "va.history.items";
const MAX_ITEMS = 50;

export interface HistoryItem {
  id: string;
  savedAt: string;
  inputKind: AnalysisResult["inputKind"];
  verdict: AnalysisResult["verdict"];
  confidence: AnalysisResult["confidence"];
  signalTitles: string[];
  domains: string[];
}

function safeStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function isHistoryEnabled(): boolean {
  return safeStorage()?.getItem(ENABLED_KEY) === "1";
}

export function setHistoryEnabled(enabled: boolean) {
  const s = safeStorage();
  if (!s) return;
  if (enabled) s.setItem(ENABLED_KEY, "1");
  else {
    s.removeItem(ENABLED_KEY);
    s.removeItem(ITEMS_KEY);
  }
  window.dispatchEvent(new Event("va-history-change"));
}

export function getHistory(): HistoryItem[] {
  const s = safeStorage();
  if (!s) return [];
  try {
    const items = JSON.parse(s.getItem(ITEMS_KEY) ?? "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export function saveToHistory(result: AnalysisResult): HistoryItem | null {
  const s = safeStorage();
  if (!s || !isHistoryEnabled()) return null;
  const item: HistoryItem = {
    id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
    savedAt: new Date().toISOString(),
    inputKind: result.inputKind,
    verdict: result.verdict,
    confidence: result.confidence,
    signalTitles: result.signals.map((x) => x.title).slice(0, 8),
    domains: result.urls.map((u) => u.registrableDomain ?? u.hostname).slice(0, 5),
  };
  s.setItem(ITEMS_KEY, JSON.stringify([item, ...getHistory()].slice(0, MAX_ITEMS)));
  window.dispatchEvent(new Event("va-history-change"));
  return item;
}

export function clearHistory() {
  safeStorage()?.removeItem(ITEMS_KEY);
  window.dispatchEvent(new Event("va-history-change"));
}

export function deleteHistoryItem(id: string) {
  const s = safeStorage();
  if (!s) return;
  s.setItem(ITEMS_KEY, JSON.stringify(getHistory().filter((i) => i.id !== id)));
  window.dispatchEvent(new Event("va-history-change"));
}
