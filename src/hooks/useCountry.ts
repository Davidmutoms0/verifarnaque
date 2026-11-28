"use client";
import { useEffect, useState } from "react";
import { getStoredCountry, setStoredCountry } from "@/lib/country";

export function useCountry(): [string | null, (c: string | null) => void, boolean] {
  const [country, setCountry] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setCountry(getStoredCountry());
    setReady(true);
    const onChange = () => setCountry(getStoredCountry());
    window.addEventListener("va-country-change", onChange);
    return () => window.removeEventListener("va-country-change", onChange);
  }, []);
  return [
    country,
    (c) => {
      setCountry(c);
      setStoredCountry(c);
    },
    ready,
  ];
}
