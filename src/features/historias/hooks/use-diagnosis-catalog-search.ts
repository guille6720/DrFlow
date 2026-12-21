"use client";

import { useCallback, useEffect, useState } from "react";

import type { ClinicalDiagnosisCatalogHit } from "@/features/historias/types/clinical-diagnosis-catalog";

const SEARCH_ERROR = "No se pudo buscar en el catálogo de diagnósticos.";

/** Búsqueda en el catálogo de diagnósticos (CIE-10 / sinónimos) con debounce mientras el combo está abierto. */
export function useDiagnosisCatalogSearch({
  query,
  open,
  minChars,
  maxResults,
  debounceMs,
  onResults,
}: {
  query: string;
  open: boolean;
  minChars: number;
  maxResults: number;
  debounceMs: number;
  /** Called after each successful search (e.g. to reset the highlighted row). */
  onResults: () => void;
}) {
  const [results, setResults] = useState<ClinicalDiagnosisCatalogHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (q: string) => {
      const trimmed = q.trim();
      if (trimmed.length < minChars) {
        setLoading(false);
        setResults([]);
        setError(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          q: trimmed,
          limit: String(maxResults),
        });
        const response = await fetch(`/api/clinical-diagnoses/search?${params.toString()}`, {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as {
          data?: ClinicalDiagnosisCatalogHit[];
          error?: string;
        } | null;
        if (!response.ok) {
          setError(payload?.error ?? SEARCH_ERROR);
          setResults([]);
          return;
        }
        setResults(payload?.data ?? []);
        onResults();
      } catch {
        setError(SEARCH_ERROR);
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [maxResults, minChars, onResults]
  );

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => void search(query), debounceMs);
    return () => window.clearTimeout(timer);
  }, [query, open, search, debounceMs]);

  return { results, loading, error, clearResults: useCallback(() => setResults([]), []) };
}
