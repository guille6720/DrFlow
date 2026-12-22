"use client";

import { Clock, Star } from "lucide-react";

import { cn } from "@/shared/utils/cn";

import type { useClinicalFavoritesOptional } from "@/features/historias/components/historias/clinical-favorites-provider";
import { FavoriteStarButton } from "@/features/historias/components/historias/favorite-star-button";
import {
  type ClinicalFavoriteDiagnosisPayload,
  diagnosisFavoriteFingerprint,
} from "@/features/historias/types/clinical-favorites";
import type { PrioritizedDiagnosisHit } from "@/features/historias/utils/prioritize-clinical-search";

type Props = {
  entry: PrioritizedDiagnosisHit;
  highlighted: boolean;
  onHighlight: () => void;
  favorites: ReturnType<typeof useClinicalFavoritesOptional>;
  onPick: (payload: ClinicalFavoriteDiagnosisPayload) => void;
};

/** Una fila del listado de diagnósticos (favorito, reciente o catálogo con CIE-10 / SNOMED). */
export function DiagnosisAutocompleteOption({ entry, highlighted, onHighlight, favorites, onPick }: Props) {
  if (entry.source === "separator") {
    return <li role="separator" className="my-1 border-t border-slate-200" aria-hidden />;
  }

  const payload = entry.payload;
  const starred = Boolean(favorites?.isFavorite("diagnosis", diagnosisFavoriteFingerprint(payload)));
  const isFavoriteRow = entry.source === "favorite";
  const isRecentRow = entry.source === "recent";

  return (
    <li role="presentation">
      <div
        className={cn(
          "flex w-full items-start gap-2 px-3 py-2 text-left transition-colors",
          highlighted && (isFavoriteRow || isRecentRow ? "bg-amber-500/10" : "bg-sky-500/10")
        )}
        onMouseEnter={onHighlight}
      >
        <button
          type="button"
          role="option"
          aria-selected={highlighted}
          onClick={() => onPick(payload)}
          className="min-w-0 flex-1 text-left"
        >
          <p className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900">
            {isFavoriteRow ? <Star className="h-3 w-3 fill-current text-amber-500" aria-hidden /> : null}
            {isRecentRow ? <Clock className="h-3 w-3 text-slate-500" aria-hidden /> : null}
            {payload.name}
          </p>
          {isFavoriteRow ? <p className="mt-0.5 text-xs text-amber-800/80">Favorito</p> : null}
          {isRecentRow ? <p className="mt-0.5 text-xs text-slate-500">Usado recientemente</p> : null}
          {entry.source === "catalog" ? (
            <p className="mt-0.5 text-xs text-slate-500">
              {payload.cie10_code ? `CIE-10: ${payload.cie10_code}` : "Sin CIE-10"}
              {payload.snomed_code ? ` · SNOMED: ${payload.snomed_code}` : ""}
            </p>
          ) : null}
        </button>
        {favorites ? (
          <FavoriteStarButton
            active={starred}
            label={payload.name}
            onToggle={() => void favorites.toggleDiagnosisFavorite(payload)}
          />
        ) : null}
      </div>
    </li>
  );
}
