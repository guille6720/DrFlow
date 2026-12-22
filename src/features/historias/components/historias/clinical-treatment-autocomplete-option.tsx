"use client";

import { Clock, Star } from "lucide-react";

import { cn } from "@/shared/utils/cn";

import type { useClinicalFavoritesOptional } from "@/features/historias/components/historias/clinical-favorites-provider";
import { FavoriteStarButton } from "@/features/historias/components/historias/favorite-star-button";
import {
  type ClinicalFavoriteTreatmentPayload,
  treatmentFavoriteFingerprint,
} from "@/features/historias/types/clinical-favorites";
import type { ClinicalTreatmentCatalogHit } from "@/features/historias/types/clinical-treatment-catalog";
import { CLINICAL_TREATMENT_KIND_LABELS } from "@/features/historias/types/clinical-treatment-catalog";
import type { TreatmentListItem } from "@/features/historias/utils/clinical-treatment-autocomplete-items";

type Props = {
  entry: TreatmentListItem;
  highlighted: boolean;
  onHighlight: () => void;
  selectedKeys: Set<string>;
  favorites: ReturnType<typeof useClinicalFavoritesOptional>;
  onSelectCatalog: (item: ClinicalTreatmentCatalogHit) => void;
  onSelectFavorite: (payload: ClinicalFavoriteTreatmentPayload) => void;
};

/** Una fila del listado de sugerencias de tratamiento (favorito, reciente o catálogo). */
export function ClinicalTreatmentAutocompleteOption({
  entry,
  highlighted,
  onHighlight,
  selectedKeys,
  favorites,
  onSelectCatalog,
  onSelectFavorite,
}: Props) {
  if (entry.source === "separator") {
    return <li role="separator" className="my-1 border-t border-slate-200" aria-hidden />;
  }

  if (entry.source === "favorite" || entry.source === "recent") {
    const payload = entry.payload;
    const isFavoriteRow = entry.source === "favorite";
    return (
      <li role="presentation">
        <div
          className={cn("flex w-full items-start gap-2 px-3 py-2", highlighted && "bg-amber-500/10")}
          onMouseEnter={onHighlight}
        >
          <button
            type="button"
            role="option"
            aria-selected={highlighted}
            onClick={() => onSelectFavorite(payload)}
            className="min-w-0 flex-1 text-left"
          >
            <p className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900">
              {isFavoriteRow ? (
                <Star className="h-3 w-3 fill-current text-amber-500" aria-hidden />
              ) : (
                <Clock className="h-3 w-3 text-slate-500" aria-hidden />
              )}
              {payload.product}
            </p>
            <p className="text-xs text-slate-500">{isFavoriteRow ? "Favorito" : "Usado recientemente"}</p>
          </button>
          {favorites ? (
            <FavoriteStarButton
              active={Boolean(favorites.isFavorite("treatment", treatmentFavoriteFingerprint(payload)))}
              label={payload.product}
              onToggle={() => void favorites.toggleTreatmentFavorite(payload)}
            />
          ) : null}
        </div>
      </li>
    );
  }

  const item = entry.item;
  const payload: ClinicalFavoriteTreatmentPayload = {
    product: item.name,
    kind: item.kind,
    category: item.category,
    clinical_treatment_id: item.id,
  };
  const already = selectedKeys.has(`${item.id}|${item.kind}|${item.name}`.trim().toLowerCase());
  const starred = Boolean(favorites?.isFavorite("treatment", treatmentFavoriteFingerprint(payload)));
  return (
    <li role="presentation">
      <div
        className={cn(
          "flex w-full items-start gap-2 px-3 py-2",
          highlighted && "bg-sky-500/10",
          already && "opacity-50"
        )}
        onMouseEnter={onHighlight}
      >
        <button
          type="button"
          role="option"
          aria-selected={highlighted}
          disabled={already}
          onClick={() => onSelectCatalog(item)}
          className="min-w-0 flex-1 text-left"
        >
          <p className="text-sm font-semibold text-slate-900">{item.name}</p>
          <p className="text-xs text-slate-500">
            {CLINICAL_TREATMENT_KIND_LABELS[item.kind]}
            {already ? " · Ya agregado" : ""}
          </p>
        </button>
        {favorites ? (
          <FavoriteStarButton
            active={starred}
            label={item.name}
            onToggle={() => void favorites.toggleTreatmentFavorite(payload)}
          />
        ) : null}
      </div>
    </li>
  );
}
