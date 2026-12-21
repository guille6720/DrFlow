"use client";

import { useCallback, useEffect, useState } from "react";

import { searchClinicalTreatments } from "@/features/historias/actions/clinical-treatments";
import type { ClinicalTreatmentCatalogHit } from "@/features/historias/types/clinical-treatment-catalog";

import type { MedicationCatalogResult } from "@/types/pharmacology";

export const MEDICATION_SEARCH_MIN_QUERY = 2;
const SEARCH_ERROR = "No se pudo buscar el vademécum.";

/**
 * Busca en el vademécum (API) con debounce mientras el panel está abierto;
 * si no hay resultados, cae al catálogo clínico de tratamientos farmacológicos.
 */
export function useMedicationCatalogSearch({
  query,
  open,
  onResults,
}: {
  query: string;
  open: boolean;
  /** Called after each successful search (e.g. to reset the highlighted row). */
  onResults: () => void;
}) {
  const [results, setResults] = useState<MedicationCatalogResult[]>([]);
  const [clinicalResults, setClinicalResults] = useState<ClinicalTreatmentCatalogHit[]>([]);
  const [catalogEmpty, setCatalogEmpty] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearResults = useCallback(() => {
    setResults([]);
    setClinicalResults([]);
  }, []);

  const search = useCallback(
    async (q: string) => {
      if (q.trim().length < MEDICATION_SEARCH_MIN_QUERY) {
        clearResults();
        setCatalogEmpty(false);
        setError(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ q: q.trim(), limit: "24" });
        const response = await fetch(`/api/medications/search?${params.toString()}`, {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as {
          data?: MedicationCatalogResult[];
          error?: string;
        } | null;

        if (!response.ok) {
          setError(payload?.error ?? SEARCH_ERROR);
          clearResults();
          setCatalogEmpty(false);
          return;
        }

        const meds = payload?.data ?? [];
        setResults(meds);
        setCatalogEmpty(meds.length === 0);

        if (meds.length === 0) {
          const clinical = await searchClinicalTreatments(q, { limit: 12, kind: "pharmacologic" });
          setClinicalResults(clinical.data ?? []);
          if (clinical.error && !meds.length) {
            setError(clinical.error);
          }
        } else {
          setClinicalResults([]);
        }

        onResults();
      } catch {
        setError(SEARCH_ERROR);
        clearResults();
        setCatalogEmpty(false);
      } finally {
        setLoading(false);
      }
    },
    [clearResults, onResults]
  );

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => void search(query), 280);
    return () => window.clearTimeout(timer);
  }, [query, open, search]);

  return { results, clinicalResults, catalogEmpty, loading, error, clearResults };
}
