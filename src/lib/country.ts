"use client";
/** Pays choisi par l'utilisateur (stocké localement, jamais déduit automatiquement). */
const KEY = "va.country";

export function getStoredCountry(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setStoredCountry(code: string | null) {
  try {
    if (code) window.localStorage.setItem(KEY, code);
    else window.localStorage.removeItem(KEY);
    window.dispatchEvent(new Event("va-country-change"));
  } catch {
    /* stockage indisponible : le choix n'est pas mémorisé */
  }
}
