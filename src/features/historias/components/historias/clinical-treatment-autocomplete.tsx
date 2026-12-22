"use client";

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { FloatingAnchorPanel } from "@/core/components/ui/floating-anchor-panel";

import { cn } from "@/shared/utils/cn";

import { searchClinicalTreatments } from "@/features/historias/actions/clinical-treatments";
import { useClinicalFavoritesOptional } from "@/features/historias/components/historias/clinical-favorites-provider";
import { ClinicalFavoritesQuickList } from "@/features/historias/components/historias/clinical-favorites-quick-list";
import { ClinicalRecentUsageQuickList } from "@/features/historias/components/historias/clinical-recent-usage-quick-list";
import { ClinicalTreatmentAutocompleteOption } from "@/features/historias/components/historias/clinical-treatment-autocomplete-option";
import { ClinicalTreatmentChips } from "@/features/historias/components/historias/clinical-treatment-chips";
import {
  type ClinicalFavoriteTreatmentPayload,
  treatmentFavoriteFingerprint,
} from "@/features/historias/types/clinical-favorites";
import type { ClinicalTreatmentCatalogHit } from "@/features/historias/types/clinical-treatment-catalog";
import { CLINICAL_TREATMENT_KIND_LABELS } from "@/features/historias/types/clinical-treatment-catalog";
import type { ClinicalTreatmentEntry } from "@/features/historias/utils/clinical-structured-entries";
import {
  buildTreatmentListItems,
  entryKey,
  payloadFromFavorite,
  payloadFromRecent,
} from "@/features/historias/utils/clinical-treatment-autocomplete-items";

import { Button } from "@/components/ui/button";

const MIN_QUERY_LENGTH = 2;

type Props = {
  treatments: ClinicalTreatmentEntry[];
  onTreatmentsChange: (treatments: ClinicalTreatmentEntry[]) => void;
  className?: string;
  highlighted?: boolean;
  label?: string;
  placeholder?: string;
  kindFilter?: ClinicalTreatmentCatalogHit["kind"];
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
};

export function ClinicalTreatmentAutocomplete({
  treatments,
  onTreatmentsChange,
  className,
  highlighted = false,
  label = "Tratamiento / conducta",
  placeholder = "Buscar tratamiento…",
  kindFilter,
  searchInputRef,
}: Props) {
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const listPanelRef = useRef<HTMLDivElement>(null);
  const localInputRef = useRef<HTMLInputElement>(null);
  const favorites = useClinicalFavoritesOptional();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ClinicalTreatmentCatalogHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const panelOpen = open && query.trim().length >= MIN_QUERY_LENGTH;

  const selectedKeys = useMemo(() => new Set(treatments.map(entryKey)), [treatments]);
  const allTreatmentFavorites = favorites?.byKind("treatment") ?? [];
  const allTreatmentRecent = favorites?.recentByKind("treatment") ?? [];

  const listItems = useMemo(
    () =>
      buildTreatmentListItems({
        matchingFavorites: favorites?.matchingFavorites("treatment", query) ?? [],
        matchingRecent: favorites?.matchingRecent("treatment", query) ?? [],
        results,
      }),
    [favorites, query, results]
  );

  function assignInputRef(node: HTMLInputElement | null) {
    localInputRef.current = node;
    if (searchInputRef) searchInputRef.current = node;
  }

  const search = useCallback(
    async (q: string) => {
      if (q.trim().length < MIN_QUERY_LENGTH) {
        setResults([]);
        setError(null);
        return;
      }
      setLoading(true);
      setError(null);
      const res = await searchClinicalTreatments(q, { limit: 12, kind: kindFilter });
      setLoading(false);
      if (res.error) {
        setError(res.error);
        setResults([]);
        return;
      }
      setResults(res.data ?? []);
      setHighlight(0);
    },
    [kindFilter]
  );

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => void search(query), 280);
    return () => window.clearTimeout(timer);
  }, [query, open, search]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const target = event.target as Node;
      if (containerRef.current?.contains(target)) return;
      if (listPanelRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function addEntry(entry: ClinicalTreatmentEntry) {
    const key = entryKey(entry);
    if (selectedKeys.has(key)) return;
    onTreatmentsChange([...treatments, entry]);
    void favorites?.rememberTreatmentUsage({
      product: entry.product,
      kind: entry.kind ?? null,
      category: entry.category ?? null,
      clinical_treatment_id: entry.clinical_treatment_id ?? null,
    });
  }

  function handleSelect(item: ClinicalTreatmentCatalogHit) {
    addEntry({
      product: item.name,
      kind: item.kind,
      category: item.category,
      clinical_treatment_id: item.id,
      status: "Actual",
      catalog_source: "clinical_treatments",
    });
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  function handleSelectFavorite(payload: ClinicalFavoriteTreatmentPayload) {
    addEntry({
      product: payload.product,
      kind: (payload.kind as ClinicalTreatmentEntry["kind"]) ?? "free_text",
      category: payload.category ?? "Favorito",
      clinical_treatment_id: payload.clinical_treatment_id ?? null,
      status: "Actual",
      catalog_source: "clinical_favorite",
    });
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  function handleAddFreeText() {
    const name = query.trim();
    if (!name) return;
    addEntry({
      product: name,
      kind: kindFilter ?? "free_text",
      category: kindFilter ? CLINICAL_TREATMENT_KIND_LABELS[kindFilter] : "Texto libre",
      status: "Actual",
    });
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  function handleRemove(index: number) {
    onTreatmentsChange(treatments.filter((_, i) => i !== index));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && listItems.length > 0) {
      event.preventDefault();
      setHighlight((h) => Math.min(h + 1, listItems.length - 1));
      return;
    }
    if (event.key === "ArrowUp" && listItems.length > 0) {
      event.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const item = listItems[highlight];
      if (item?.source === "favorite" || item?.source === "recent") handleSelectFavorite(item.payload);
      else if (item?.source === "catalog") handleSelect(item.item);
      else handleAddFreeText();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div ref={containerRef} className="relative space-y-1.5">
        <label htmlFor={listId} className="mb-1.5 block text-sm font-medium drflow-ehr-label">
          {label}
        </label>
        <div ref={anchorRef}>
          <input
            ref={assignInputRef}
            id={listId}
            type="text"
            role="combobox"
            aria-expanded={panelOpen}
            aria-autocomplete="list"
            aria-controls={`${listId}-listbox`}
            placeholder={placeholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            className={cn(
              "drflow-clinical-combobox-input w-full rounded-md py-2.5 px-3 focus:ring-2 focus:ring-sky-400/50",
              highlighted && "ring-2 ring-sky-400/50"
            )}
          />
        </div>

        <FloatingAnchorPanel
          anchorRef={anchorRef}
          open={panelOpen}
          preferredMaxHeight={320}
          className="rounded-md border border-slate-200 bg-white shadow-xl"
        >
          <div
            ref={listPanelRef}
            onMouseDown={(e) => e.preventDefault()}
            className="drflow-clinical-combobox-list"
          >
            {loading ? (
              <p className="inline-flex items-center gap-1 px-3 py-2 text-xs text-slate-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Buscando…
              </p>
            ) : null}
            {error ? (
              <p className="px-3 py-2 text-xs font-medium text-red-700" role="alert">
                {error}
              </p>
            ) : null}
            {!loading && !error && listItems.length === 0 ? (
              <p className="px-3 py-2 text-xs font-medium text-slate-700">
                Sin resultados para &quot;{query}&quot;. Probá &quot;IECA&quot;, &quot;antiinflamatorio&quot; o
                &quot;+ Agregar tratamiento&quot;.
              </p>
            ) : null}
            {!loading && listItems.length > 0 ? (
              <ul id={`${listId}-listbox`} role="listbox" className="py-1">
                {listItems.map((entry, index) => (
                  <ClinicalTreatmentAutocompleteOption
                    key={entry.key}
                    entry={entry}
                    highlighted={index === highlight}
                    onHighlight={() => setHighlight(index)}
                    selectedKeys={selectedKeys}
                    favorites={favorites}
                    onSelectCatalog={handleSelect}
                    onSelectFavorite={handleSelectFavorite}
                  />
                ))}
              </ul>
            ) : null}
          </div>
        </FloatingAnchorPanel>

        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleAddFreeText}
            disabled={!query.trim()}
          >
            + Agregar tratamiento
          </Button>
        </div>

        {favorites && open ? (
          <>
            <ClinicalFavoritesQuickList
              title="Mis tratamientos frecuentes"
              favorites={allTreatmentFavorites}
              onPick={(fav) => handleSelectFavorite(payloadFromFavorite(fav))}
              onToggleFavorite={(fav) => {
                void favorites.toggleTreatmentFavorite(payloadFromFavorite(fav));
              }}
            />
            <ClinicalRecentUsageQuickList
              items={allTreatmentRecent.filter(
                (r) =>
                  !favorites.isFavorite(
                    "treatment",
                    treatmentFavoriteFingerprint(payloadFromRecent(r))
                  )
              )}
              onPick={(row) => handleSelectFavorite(payloadFromRecent(row))}
            />
          </>
        ) : null}

        <p className="drflow-clinical-combobox-hint text-xs">
          Prioridad: ⭐ favoritos · 🕘 recientes · catálogo
        </p>
      </div>

      <ClinicalTreatmentChips treatments={treatments} favorites={favorites} onRemove={handleRemove} />
    </div>
  );
}
