"use client";

import { Clock, Star } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/utils/cn";

import type { useClinicalFavoritesOptional } from "@/features/historias/components/historias/clinical-favorites-provider";
import { FavoriteStarButton } from "@/features/historias/components/historias/favorite-star-button";
import {
  type ClinicalFavoriteMedicationPayload,
  medicationFavoriteFingerprint,
} from "@/features/historias/types/clinical-favorites";
import type { ClinicalTreatmentCatalogHit } from "@/features/historias/types/clinical-treatment-catalog";
import { CLINICAL_TREATMENT_KIND_LABELS } from "@/features/historias/types/clinical-treatment-catalog";
import {
  catalogHitMeta,
  clinicalToMedication,
  favoriteToMedication,
  type ListItem,
  medicationIdentityKey,
  payloadFromMed,
} from "@/features/historias/utils/medication-autocomplete-items";
import {
  catalogToMedicationSelection,
  formatVademecumPrescriptionSubtitle,
} from "@/features/recetas/components/recetas/vademecum-to-prescription";

import type { MedicationCatalogResult } from "@/types/pharmacology";

type Favorites = ReturnType<typeof useClinicalFavoritesOptional>;

type Props = {
  entry: ListItem;
  highlighted: boolean;
  onHighlight: () => void;
  existingKeys: Set<string>;
  favorites: Favorites;
  onSelectCatalog: (item: MedicationCatalogResult) => void;
  onSelectClinical: (item: ClinicalTreatmentCatalogHit) => void;
  onSelectFavorite: (payload: ClinicalFavoriteMedicationPayload) => void;
};

function OptionRow({
  highlighted,
  highlightClass,
  dimClass,
  dimmed,
  disabled,
  onHighlight,
  onSelect,
  star,
  children,
}: {
  highlighted: boolean;
  highlightClass: string;
  dimClass: string;
  dimmed: boolean;
  disabled: boolean;
  onHighlight: () => void;
  onSelect: () => void;
  star: ReactNode;
  children: ReactNode;
}) {
  return (
    <li role="presentation">
      <div
        className={cn(
          "flex w-full items-start gap-2 px-3 py-2",
          highlighted && highlightClass,
          dimmed && dimClass
        )}
        onMouseEnter={onHighlight}
      >
        <button
          type="button"
          role="option"
          aria-selected={highlighted}
          disabled={disabled}
          onClick={onSelect}
          className="min-w-0 flex-1 text-left"
        >
          {children}
        </button>
        {star}
      </div>
    </li>
  );
}

/** Una fila del listado de sugerencias de medicación (favorito, reciente, catálogo clínico o vademécum). */
export function MedicationAutocompleteOption({
  entry,
  highlighted,
  onHighlight,
  existingKeys,
  favorites,
  onSelectCatalog,
  onSelectClinical,
  onSelectFavorite,
}: Props) {
  if (entry.source === "separator") {
    return <li role="separator" className="my-1 border-t border-slate-200" aria-hidden />;
  }

  const star = (payload: ClinicalFavoriteMedicationPayload, label: string) =>
    favorites ? (
      <FavoriteStarButton
        active={Boolean(favorites.isFavorite("medication", medicationFavoriteFingerprint(payload)))}
        label={label}
        onToggle={() => void favorites.toggleMedicationFavorite(payload)}
      />
    ) : null;

  if (entry.source === "favorite" || entry.source === "recent") {
    const payload = entry.payload;
    const alreadyAdded = existingKeys.has(medicationIdentityKey(favoriteToMedication(payload)));
    const isFavoriteRow = entry.source === "favorite";
    return (
      <OptionRow
        highlighted={highlighted}
        highlightClass="bg-amber-500/10"
        dimClass="opacity-50"
        dimmed={alreadyAdded}
        disabled={alreadyAdded}
        onHighlight={onHighlight}
        onSelect={() => onSelectFavorite(payload)}
        star={star(payload, payload.generic_name)}
      >
        <p className="inline-flex items-center gap-1 text-sm font-semibold uppercase tracking-wide text-slate-900">
          {isFavoriteRow ? (
            <Star className="h-3 w-3 fill-current text-amber-500" aria-hidden />
          ) : (
            <Clock className="h-3 w-3 text-slate-500" aria-hidden />
          )}
          {payload.active_ingredient || payload.generic_name}
        </p>
        {payload.brand_name ? (
          <p className="text-xs font-medium text-slate-700">Comercial: {payload.brand_name}</p>
        ) : null}
        <p className="text-xs text-slate-500">{isFavoriteRow ? "Favorito" : "Usado recientemente"}</p>
      </OptionRow>
    );
  }

  const addedHint = <p className="drflow-clinical-combobox-option-added mt-0.5">Ya agregado</p>;

  if (entry.source === "clinical") {
    const item = entry.item;
    const draft = clinicalToMedication(item);
    const alreadyAdded = existingKeys.has(medicationIdentityKey(draft));
    return (
      <OptionRow
        highlighted={highlighted}
        highlightClass="bg-sky-500/10"
        dimClass="opacity-50"
        dimmed={alreadyAdded}
        disabled={alreadyAdded}
        onHighlight={onHighlight}
        onSelect={() => onSelectClinical(item)}
        star={star(payloadFromMed(draft), item.name)}
      >
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-900">{item.name}</p>
        <p className="text-xs text-slate-600">
          {CLINICAL_TREATMENT_KIND_LABELS[item.kind]}
          {item.category ? ` · ${item.category}` : ""}
        </p>
        {alreadyAdded ? addedHint : null}
      </OptionRow>
    );
  }

  const item = entry.item;
  const draft = catalogToMedicationSelection(item);
  const alreadyAdded = existingKeys.has(medicationIdentityKey(draft));
  const brand = item.brand_name.trim();
  const active = item.active_ingredient.trim();
  return (
    <OptionRow
      highlighted={highlighted}
      highlightClass="bg-teal-500/10"
      dimClass="drflow-clinical-combobox-option-disabled"
      dimmed={alreadyAdded}
      disabled={false}
      onHighlight={onHighlight}
      onSelect={() => onSelectCatalog(item)}
      star={star(payloadFromMed(draft), active)}
    >
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-900">{active}</p>
      {brand && brand.toLowerCase() !== active.toLowerCase() ? (
        <p className="text-xs font-medium text-slate-700">Comercial: {brand}</p>
      ) : null}
      <p className="text-xs text-slate-600">{catalogHitMeta(item)}</p>
      <p className="text-xs text-slate-600">{formatVademecumPrescriptionSubtitle(item)}</p>
      {alreadyAdded ? addedHint : null}
    </OptionRow>
  );
}
