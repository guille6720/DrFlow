"use client";

import { X } from "lucide-react";

import type { useClinicalFavoritesOptional } from "@/features/historias/components/historias/clinical-favorites-provider";
import { FavoriteStarButton } from "@/features/historias/components/historias/favorite-star-button";
import { medicationFavoriteFingerprint } from "@/features/historias/types/clinical-favorites";
import { payloadFromMed } from "@/features/historias/utils/medication-autocomplete-items";
import { formatPrescriptionMedicationLabel } from "@/features/recetas/utils/format-prescription-medication-label";

import type { PrescriptionMedication } from "@/types/prescription";

const INPUT_CLASS = "drflow-clinical-combobox-input mt-1 w-full rounded-md px-2 py-1.5 text-xs";

type TextFieldKey =
  | "brand_name"
  | "presentation"
  | "concentration"
  | "pharmaceutical_form"
  | "dose"
  | "route";

/** Campos de texto simples, en el orden en que se muestran. */
const TEXT_FIELDS: Array<{ key: TextFieldKey; label: string; placeholder?: string }> = [
  { key: "brand_name", label: "Nombre comercial" },
  { key: "presentation", label: "Presentación" },
  { key: "concentration", label: "Concentración", placeholder: "Ej: 500 mg" },
  { key: "pharmaceutical_form", label: "Forma farmacéutica", placeholder: "Ej: comprimidos" },
  { key: "dose", label: "Dosis", placeholder: "Completar (ej: 500 mg)" },
  { key: "route", label: "Vía", placeholder: "Completar (ej: oral)" },
];

type Props = {
  med: PrescriptionMedication;
  favorites: ReturnType<typeof useClinicalFavoritesOptional>;
  onChange: (patch: Partial<PrescriptionMedication>) => void;
  onRemove: () => void;
};

/** Medicamento ya agregado a la consulta, con sus datos de prescripción editables. */
export function MedicationSelectedCard({ med, favorites, onChange, onRemove }: Props) {
  const payload = payloadFromMed(med);
  const starred = Boolean(
    favorites?.isFavorite("medication", medicationFavoriteFingerprint(payload))
  );

  return (
    <li className="rounded-md border border-teal-500/30 bg-teal-500/5 p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-slate-800">
          {formatPrescriptionMedicationLabel({
            ...med,
            dose: undefined,
            frequency: undefined,
            posology: "",
          })}
        </p>
        <div className="flex items-center gap-1">
          {favorites ? (
            <FavoriteStarButton
              active={starred}
              label={med.generic_name}
              onToggle={() => void favorites.toggleMedicationFavorite(payload)}
            />
          ) : null}
          <button
            type="button"
            aria-label={`Quitar ${formatPrescriptionMedicationLabel(med)}`}
            onClick={onRemove}
            className="rounded-full p-0.5 hover:bg-teal-500/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-xs text-slate-600">
          Medicamento
          <input
            type="text"
            value={med.generic_name}
            onChange={(e) =>
              onChange({ generic_name: e.target.value, active_ingredient: e.target.value })
            }
            className={INPUT_CLASS}
          />
        </label>
        {TEXT_FIELDS.map((field) => (
          <label key={field.key} className="block text-xs text-slate-600">
            {field.label}
            <input
              type="text"
              value={med[field.key] ?? ""}
              placeholder={field.placeholder}
              onChange={(e) => onChange({ [field.key]: e.target.value })}
              className={INPUT_CLASS}
            />
          </label>
        ))}
        <label className="block text-xs text-slate-600">
          Frecuencia
          <input
            type="text"
            value={med.frequency ?? ""}
            placeholder="Completar (ej: cada 8 hs)"
            onChange={(e) => onChange({ frequency: e.target.value, posology: e.target.value })}
            className={INPUT_CLASS}
          />
        </label>
        <label className="block text-xs text-slate-600">
          Duración (días)
          <input
            type="number"
            min={1}
            value={med.duration_days ?? ""}
            placeholder="Completar"
            onChange={(e) => {
              const raw = e.target.value.trim();
              onChange({ duration_days: raw === "" ? undefined : Number(raw) });
            }}
            className={INPUT_CLASS}
          />
        </label>
        <label className="block text-xs text-slate-600">
          Cantidad
          <input
            type="number"
            min={0}
            value={med.quantity || ""}
            placeholder="Completar"
            onChange={(e) => {
              const raw = e.target.value.trim();
              onChange({ quantity: raw === "" ? 0 : Number(raw) });
            }}
            className={INPUT_CLASS}
          />
        </label>
        <label className="block text-xs text-slate-600 sm:col-span-2">
          Indicaciones
          <input
            type="text"
            value={med.instructions ?? ""}
            placeholder="Indicaciones específicas del medicamento"
            onChange={(e) => onChange({ instructions: e.target.value })}
            className={INPUT_CLASS}
          />
        </label>
      </div>
    </li>
  );
}
