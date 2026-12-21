"use client";

import { X } from "lucide-react";

import type { useClinicalFavoritesOptional } from "@/features/historias/components/historias/clinical-favorites-provider";
import { FavoriteStarButton } from "@/features/historias/components/historias/favorite-star-button";
import { treatmentFavoriteFingerprint } from "@/features/historias/types/clinical-favorites";
import type { ClinicalTreatmentEntry } from "@/features/historias/utils/clinical-structured-entries";
import {
  entryKey,
  treatmentPayloadFromEntry,
} from "@/features/historias/utils/clinical-treatment-autocomplete-items";

type Props = {
  treatments: ClinicalTreatmentEntry[];
  favorites: ReturnType<typeof useClinicalFavoritesOptional>;
  onRemove: (index: number) => void;
};

/** Tratamientos ya cargados, como chips con favorito y quitar. */
export function ClinicalTreatmentChips({ treatments, favorites, onRemove }: Props) {
  if (treatments.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {treatments.map((t, index) => {
        const payload = treatmentPayloadFromEntry(t);
        const starred = Boolean(
          favorites?.isFavorite("treatment", treatmentFavoriteFingerprint(payload))
        );
        return (
          <li
            key={`${entryKey(t)}-${index}`}
            className="inline-flex max-w-full items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-800"
          >
            <span className="truncate font-medium">{t.product}</span>
            {favorites ? (
              <FavoriteStarButton
                active={starred}
                label={t.product}
                onToggle={() => void favorites.toggleTreatmentFavorite(payload)}
              />
            ) : null}
            <button
              type="button"
              aria-label={`Quitar ${t.product}`}
              onClick={() => onRemove(index)}
              className="rounded-full p-0.5 hover:bg-slate-200"
            >
              <X className="h-3 w-3" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
