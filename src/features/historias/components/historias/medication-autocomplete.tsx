"use client";

import { Loader2, Search } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { FloatingAnchorPanel } from "@/core/components/ui/floating-anchor-panel";

import { cn } from "@/shared/utils/cn";

import { useClinicalFavoritesOptional } from "@/features/historias/components/historias/clinical-favorites-provider";
import { ClinicalFavoritesQuickList } from "@/features/historias/components/historias/clinical-favorites-quick-list";
import { ClinicalRecentUsageQuickList } from "@/features/historias/components/historias/clinical-recent-usage-quick-list";
import { MedicationAutocompleteOption } from "@/features/historias/components/historias/medication-autocomplete-option";
import { MedicationSelectedCard } from "@/features/historias/components/historias/medication-selected-card";
import {
  MEDICATION_SEARCH_MIN_QUERY,
  useMedicationCatalogSearch,
} from "@/features/historias/hooks/use-medication-catalog-search";
import {
  type ClinicalFavoriteMedicationPayload,
  medicationFavoriteFingerprint,
} from "@/features/historias/types/clinical-favorites";
import type { ClinicalTreatmentCatalogHit } from "@/features/historias/types/clinical-treatment-catalog";
import {
  buildMedicationListItems,
  clinicalToMedication,
  favoriteToMedication,
  medicationIdentityKey,
  payloadFromFavorite,
  payloadFromMed,
  payloadFromRecent,
} from "@/features/historias/utils/medication-autocomplete-items";
import {
  catalogToMedicationSelection,
} from "@/features/recetas/components/recetas/vademecum-to-prescription";
import { medicationCatalogSearchLabel } from "@/features/recetas/utils/medication-catalog-utils";

import { Button } from "@/components/ui/button";
import type { MedicationCatalogResult } from "@/types/pharmacology";
import type { PrescriptionMedication } from "@/types/prescription";

type Props = {
  medications: PrescriptionMedication[];
  onMedicationsChange: (medications: PrescriptionMedication[]) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  className?: string;
  highlighted?: boolean;
  label?: string;
  placeholder?: string;
};

export function MedicationAutocomplete({
  medications,
  onMedicationsChange,
  searchInputRef,
  className,
  highlighted = false,
  label = "Medicación",
  placeholder = "Buscar medicamento…",
}: Props) {
  const listId = useId();
  const internalSearchRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const listPanelRef = useRef<HTMLDivElement>(null);
  const favorites = useClinicalFavoritesOptional();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const panelOpen = open && query.trim().length >= MEDICATION_SEARCH_MIN_QUERY;
  const resetHighlight = useCallback(() => setHighlight(0), []);
  const { results, clinicalResults, catalogEmpty, loading, error, clearResults } =
    useMedicationCatalogSearch({ query, open, onResults: resetHighlight });

  const existingKeys = new Set(medications.map(medicationIdentityKey));
  const allMedicationFavorites = favorites?.byKind("medication") ?? [];
  const allMedicationRecent = favorites?.recentByKind("medication") ?? [];

  const listItems = useMemo(
    () =>
      buildMedicationListItems({
        matchingFavorites: favorites?.matchingFavorites("medication", query) ?? [],
        matchingRecent: favorites?.matchingRecent("medication", query) ?? [],
        results,
        clinicalResults,
      }),
    [clinicalResults, favorites, query, results]
  );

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

  function assignSearchRef(node: HTMLInputElement | null) {
    internalSearchRef.current = node;
    if (searchInputRef) searchInputRef.current = node;
  }

  function updateMed(index: number, patch: Partial<PrescriptionMedication>) {
    const next = [...medications];
    next[index] = { ...medications[index], ...patch };
    onMedicationsChange(next);
  }

  function addMedication(med: PrescriptionMedication) {
    const key = medicationIdentityKey(med);
    if (!existingKeys.has(key)) {
      onMedicationsChange([...medications, med]);
    }
    void favorites?.rememberMedicationUsage(payloadFromMed(med));
    setQuery("");
    clearResults();
    setOpen(false);
    internalSearchRef.current?.focus();
  }

  function handleSelect(item: MedicationCatalogResult) {
    addMedication(catalogToMedicationSelection(item));
  }

  function handleSelectClinical(item: ClinicalTreatmentCatalogHit) {
    addMedication(clinicalToMedication(item));
  }

  function handleSelectFavorite(payload: ClinicalFavoriteMedicationPayload) {
    addMedication(favoriteToMedication(payload));
  }

  function handleAddManual() {
    const name = query.trim();
    if (!name) return;
    addMedication({
      generic_name: name,
      active_ingredient: name,
      brand_name: "",
      presentation: "",
      concentration: "",
      pharmaceutical_form: "",
      quantity: 0,
      posology: "",
      dose: "",
      frequency: "",
      route: "",
      instructions: "",
      search_source: "manual",
    });
  }

  function handleRemove(index: number) {
    onMedicationsChange(medications.filter((_, i) => i !== index));
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && listItems.length === 0 && query.trim()) {
      event.preventDefault();
      handleAddManual();
      return;
    }
    if (!open || listItems.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlight((h) => Math.min(h + 1, listItems.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = listItems[highlight];
      if (item?.source === "favorite" || item?.source === "recent") handleSelectFavorite(item.payload);
      else if (item?.source === "catalog") handleSelect(item.item);
      else if (item?.source === "clinical") handleSelectClinical(item.item);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div ref={containerRef} className="relative">
        <label htmlFor={listId} className="mb-1.5 block text-sm font-medium drflow-ehr-label">
          {label}
        </label>
        <div ref={anchorRef} className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={assignSearchRef}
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
            onKeyDown={handleSearchKeyDown}
            className={cn(
              "drflow-clinical-combobox-input py-2.5 pl-10 pr-10 focus:ring-2 focus:ring-teal-400/60",
              highlighted && "ring-2 ring-teal-400/60"
            )}
          />
          {loading ? (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-teal-600" />
          ) : null}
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
              <p className="px-3 py-2 text-xs text-slate-600">Buscando medicamentos…</p>
            ) : null}
            {error ? (
              <p className="px-3 py-2 text-xs font-medium text-red-700" role="alert">
                {error}
              </p>
            ) : null}
            {!loading && !error && catalogEmpty && clinicalResults.length > 0 ? (
              <p className="border-b border-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
                Vademécum sin productos. Mostrando clases terapéuticas del catálogo clínico.
              </p>
            ) : null}
            {!loading && !error && listItems.length === 0 ? (
              <p className="px-3 py-2 text-xs font-medium text-slate-700">
                {catalogEmpty
                  ? `Sin resultados para "${query}". El vademécum parece vacío; usá "Buscar tratamiento" arriba o "+ Agregar medicamento".`
                  : `Sin resultados para "${query}". Probá con más letras (ej: amoxi) o usá "+ Agregar medicamento".`}
              </p>
            ) : null}
            {!loading && listItems.length > 0 ? (
              <ul id={`${listId}-listbox`} role="listbox" className="py-1">
                {listItems.map((entry, index) => (
                  <MedicationAutocompleteOption
                    key={entry.key}
                    entry={entry}
                    highlighted={index === highlight}
                    onHighlight={() => setHighlight(index)}
                    existingKeys={existingKeys}
                    favorites={favorites}
                    onSelectCatalog={handleSelect}
                    onSelectClinical={handleSelectClinical}
                    onSelectFavorite={handleSelectFavorite}
                  />
                ))}
              </ul>
            ) : null}
          </div>
        </FloatingAnchorPanel>

        <div className="mt-1.5 flex justify-end">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleAddManual}
            disabled={!query.trim()}
          >
            + Agregar medicamento
          </Button>
        </div>

        {favorites && open ? (
          <div className="mt-2 space-y-2">
            <ClinicalFavoritesQuickList
              title="Mis medicamentos frecuentes"
              favorites={allMedicationFavorites}
              onPick={(fav) => handleSelectFavorite(payloadFromFavorite(fav))}
              onToggleFavorite={(fav) => {
                void favorites.toggleMedicationFavorite(payloadFromFavorite(fav));
              }}
            />
            <ClinicalRecentUsageQuickList
              items={allMedicationRecent.filter(
                (r) =>
                  !favorites.isFavorite(
                    "medication",
                    medicationFavoriteFingerprint(payloadFromRecent(r))
                  )
              )}
              onPick={(row) => handleSelectFavorite(payloadFromRecent(row))}
            />
          </div>
        ) : null}

        <p className="drflow-clinical-combobox-hint mt-1">
          Prioridad: ⭐ favoritos · 🕘 recientes · {medicationCatalogSearchLabel().toLowerCase()}
        </p>
      </div>

      {medications.length > 0 ? (
        <ul className="space-y-3">
          {medications.map((med, index) => (
            <MedicationSelectedCard
              key={`${med.vademecum_code ?? med.generic_name}-${index}`}
              med={med}
              favorites={favorites}
              onChange={(patch) => updateMed(index, patch)}
              onRemove={() => handleRemove(index)}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
