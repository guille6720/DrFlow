"use client";

import { cn } from "@/shared/utils/cn";

import {
  formatPatientEhrSidebarDate,
  isSameCalendarDay,
  patientEhrEvolutionBody,
} from "@/features/historias/components/historias/patient-ehr-utils";
import type {
  PatientEhrConsultation,
  PatientEhrDiagnosisRow,
  PatientEhrTreatmentRow,
} from "@/features/pacientes/utils/patient-ehr-model";

function truncate(text: string, max = 180): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

type Props = {
  consultation: PatientEhrConsultation;
  diagnosisRows: PatientEhrDiagnosisRow[];
  treatmentRows: PatientEhrTreatmentRow[];
  editingRecordId: string | null;
  archiving?: boolean;
  deletingRecordId?: string | null;
  onEditConsultation: (consultation: PatientEhrConsultation) => void;
  onDeleteConsultation: (consultation: PatientEhrConsultation) => void;
};

export function DrappHistorySidebarItem({
  consultation: c,
  diagnosisRows,
  treatmentRows,
  editingRecordId,
  archiving,
  deletingRecordId,
  onEditConsultation,
  onDeleteConsultation,
}: Props) {
  const dayDx = diagnosisRows
    .filter((d) => isSameCalendarDay(d.recordCreatedAt, c.created_at))
    .slice(0, 6);
  const dayTx = treatmentRows
    .filter((t) => isSameCalendarDay(t.recordCreatedAt, c.created_at))
    .slice(0, 8);
  const body = truncate(patientEhrEvolutionBody(c), 220);
  const timeLabel = new Date(c.created_at).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const isEditing = editingRecordId === c.id;
  return (
    <li
      className={cn(
        "border-b border-[var(--border)] px-3 py-3 text-[12px] leading-snug text-[var(--foreground)]",
        isEditing && "bg-[var(--accent-soft)]"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-[var(--primary)]">
          {formatPatientEhrSidebarDate(c.created_at)}{" "}
          <span className="font-medium text-[var(--primary)]">{c.professional_name}</span>
        </p>
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          <button
            type="button"
            onClick={() => onEditConsultation(c)}
            className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
          >
            {isEditing ? "Editando" : "Editar"}
          </button>
          <button
            type="button"
            disabled={deletingRecordId === c.id || Boolean(archiving)}
            onClick={() => onDeleteConsultation(c)}
            className="text-[11px] font-semibold text-[var(--destructive,#b91c1c)] hover:underline disabled:opacity-60"
          >
            {deletingRecordId === c.id ? "Eliminando…" : "Eliminar"}
          </button>
        </div>
      </div>
      {body ? (
        <button
          type="button"
          className="mt-2 w-full text-left"
          onClick={() => onEditConsultation(c)}
        >
          <p className="font-semibold text-[var(--foreground)]">Evoluciones</p>
          <p className="mt-0.5 text-[var(--muted-foreground)]">
            <span className="text-[var(--muted-foreground)]">{timeLabel}</span> {body}
          </p>
        </button>
      ) : null}
      {dayDx.length > 0 ? (
        <div className="mt-2">
          <p className="font-semibold text-[var(--foreground)]">Diagnósticos</p>
          <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-[var(--muted-foreground)]">
            {dayDx.map((d) => (
              <li key={d.id}>{d.name}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {dayTx.length > 0 ? (
        <div className="mt-2">
          <p className="font-semibold text-[var(--foreground)]">Tratamientos</p>
          <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-[var(--muted-foreground)]">
            {dayTx.map((t) => (
              <li key={t.id}>
                {t.product}
                {t.dose ? ` ${t.dose}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}
