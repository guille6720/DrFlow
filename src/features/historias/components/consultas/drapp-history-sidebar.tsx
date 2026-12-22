"use client";

import { useMemo } from "react";

import { DrappHistorySidebarItem } from "@/features/historias/components/consultas/drapp-history-sidebar-item";
import { formatPatientEhrSidebarDate } from "@/features/historias/components/historias/patient-ehr-utils";
import type {
  PatientEhrConsultation,
  PatientEhrDiagnosisRow,
  PatientEhrTreatmentRow,
} from "@/features/pacientes/utils/patient-ehr-model";

export function DrappHistorySidebar({
  sidebarList,
  diagnosisRows,
  treatmentRows,
  search,
  onSearchChange,
  pendingLabel,
  pendingDateIso,
  editingRecordId,
  archiving,
  deletingRecordId,
  onEditConsultation,
  onDeleteConsultation,
  onStartNew,
  onCancelEdit,
}: {
  sidebarList: PatientEhrConsultation[];
  diagnosisRows: PatientEhrDiagnosisRow[];
  treatmentRows: PatientEhrTreatmentRow[];
  search: string;
  onSearchChange: (value: string) => void;
  pendingLabel: string;
  pendingDateIso: string;
  editingRecordId: string | null;
  archiving?: boolean;
  deletingRecordId?: string | null;
  onEditConsultation: (consultation: PatientEhrConsultation) => void;
  onDeleteConsultation: (consultation: PatientEhrConsultation) => void;
  onStartNew: () => void;
  onCancelEdit: () => void;
}) {
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sidebarList;
    return sidebarList.filter((c) => {
      const hay = `${c.evolution} ${c.diagnosis} ${c.chief_complaint} ${c.professional_name}`.toLowerCase();
      return hay.includes(q);
    });
  }, [search, sidebarList]);

  return (
    <aside className="drapp-consulta-sidebar flex w-full shrink-0 flex-col border-b border-[var(--border)] bg-[var(--card)] lg:w-[300px] lg:border-b-0 lg:border-r">
      <div className="border-b border-[var(--border)] p-2.5">
        <label className="relative block">
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscador de evoluciones..."
            className="drapp-consulta-search w-full rounded border border-[var(--input)] bg-[var(--card)] py-2 pl-3 pr-2 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)] focus:ring-1 focus:ring-[var(--ring)]/40"
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="border-b border-[var(--border)] bg-[var(--muted)] px-3 py-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-[var(--primary)]">
                {formatPatientEhrSidebarDate(pendingDateIso)} {pendingLabel}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[var(--warning)]">
                {editingRecordId ? "Editando evolución" : "Consulta en curso"}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              {editingRecordId ? (
                <>
                  <button
                    type="button"
                    disabled={archiving}
                    onClick={onCancelEdit}
                    className="text-[11px] font-semibold text-[var(--destructive,#b91c1c)] hover:underline disabled:opacity-60"
                  >
                    {archiving ? "Eliminando…" : "Cancelar"}
                  </button>
                  <button
                    type="button"
                    onClick={onStartNew}
                    className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    Nueva
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>
        {filtered.length === 0 ? (
          <p className="p-4 text-center text-xs text-slate-500">Sin evoluciones previas</p>
        ) : (
          <ul>
            {filtered.map((c) => (
              <DrappHistorySidebarItem
                key={c.id}
                consultation={c}
                diagnosisRows={diagnosisRows}
                treatmentRows={treatmentRows}
                editingRecordId={editingRecordId}
                archiving={archiving}
                deletingRecordId={deletingRecordId}
                onEditConsultation={onEditConsultation}
                onDeleteConsultation={onDeleteConsultation}
              />
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
