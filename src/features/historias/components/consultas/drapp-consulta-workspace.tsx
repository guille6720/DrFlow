"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CLINICAL_RESEARCH_PROTOCOLS_FLAG } from "@/core/compliance/clinical-research-ai";
import { toast } from "@/core/notifications/toast";

import { DrappComposerToolbar } from "@/features/historias/components/consultas/drapp-composer-toolbar";
import { DrappConsultaFullModal } from "@/features/historias/components/consultas/drapp-consulta-full-modal";
import { DrappEvolutionEditor } from "@/features/historias/components/consultas/drapp-evolution-editor";
import { DrappHistorySidebar } from "@/features/historias/components/consultas/drapp-history-sidebar";
import { DrappQuickPanelOverlay } from "@/features/historias/components/consultas/drapp-quick-panel-overlay";
import { DrappVitalsHistory } from "@/features/historias/components/consultas/drapp-vitals-history";
import { useDrappQuickPanel } from "@/features/historias/components/consultas/use-drapp-quick-panel";
import { PatientEhrClinicalTables } from "@/features/historias/components/historias/patient-ehr-clinical-tables";
import { PatientEhrDemographics } from "@/features/historias/components/historias/patient-ehr-demographics";
import { PatientEhrFiltersBar } from "@/features/historias/components/historias/patient-ehr-filters-bar";
import { PatientEhrPrintMenu } from "@/features/historias/components/historias/patient-ehr-print-menu";
import { PatientEhrShellFrame } from "@/features/historias/components/historias/patient-ehr-shell-frame";
import {
  PatientEhrStateProvider,
  usePatientEhrStateContext,
} from "@/features/historias/components/historias/patient-ehr-state-context";
import type { PatientEhrViewProps } from "@/features/historias/components/historias/patient-ehr-types";
import {
  patientEhrEvolutionBody,
} from "@/features/historias/components/historias/patient-ehr-utils";
import { useDrappQuickSave } from "@/features/historias/hooks/use-drapp-quick-save";
import { useDrappRecordActions } from "@/features/historias/hooks/use-drapp-record-actions";
import { useNuevaConsultaForm } from "@/features/historias/hooks/use-nueva-consulta-form";
import { buildSavedEvolutionEntry } from "@/features/historias/utils/drapp-saved-record";
import type { PatientChartProfessional } from "@/features/pacientes/components/pacientes/patient-chart-view-types";
import type { PatientEhrClinicalRecordsPagination } from "@/features/pacientes/server/load-patient-ehr-data";
import type {
  PatientEhrDiagnosisRow,
  PatientEhrTreatmentRow,
} from "@/features/pacientes/utils/patient-ehr-model";
import { useFeatureFlag } from "@/features/plugins/components/plugins/clinic-features-provider";

import { EHR_NEW_CONSULT_FORM_ID } from "@/lib/utils/clinical-history-filename";
import { getProfessionalDisplayName } from "@/lib/utils/professional";
import type { Patient } from "@/types/database";

type Template = {
  id: string;
  name: string;
  chief_complaint_template: string | null;
  diagnosis_template: string | null;
  evolution_template: string | null;
  indications_template: string | null;
};

type Props = PatientEhrViewProps & {
  patientRecord: Patient;
  professionals: PatientChartProfessional[];
  templates: Template[];
  defaultProfessionalId?: string | null;
  clinicalRecordsPagination?: PatientEhrClinicalRecordsPagination;
  canIssue?: boolean;
  appointmentId?: string | null;
  professionalId?: string | null;
  onOpenSheet?: (sheet: "receta" | "orden" | "archivo") => void;
  onFinalize?: () => void | Promise<void>;
  finalizing?: boolean;
  /** Rendered above the consulta shell (inside EHR provider — e.g. nav chips + print). */
  headerSlot?: ReactNode;
  /** Registers a flush callback used before leaving to Historia clínica. */
  onRegisterFlushBeforeLeave?: (flush: () => Promise<boolean>) => void;
};

function DrappConsultaWorkspaceInner({
  patient,
  patientRecord,
  professionals,
  templates,
  defaultProfessionalId,
  canIssue = false,
  appointmentId = null,
  professionalId = null,
  onOpenSheet,
  onFinalize,
  finalizing = false,
  onRegisterFlushBeforeLeave,
}: Omit<
  Props,
  | "consultations"
  | "diagnosisRows"
  | "treatmentRows"
  | "attachments"
  | "prescriptions"
  | "totalConsultations"
  | "usesHceExport"
  | "clinicalRecordsPagination"
  | "embedded"
  | "headerSlot"
>) {
  const {
    filters,
    toggleFilter,
    sidebarList,
    diagnosisRows,
    treatmentRows,
    appendClinicalHistory,
    patchClinicalRecord,
    removeClinicalRecord,
    setSelectedId,
    setDayPrintAnchorIso,
    setActiveRecordId,
    registerBeforePrint,
  } = usePatientEhrStateContext();

  const [sidebarSearch, setSidebarSearch] = useState("");
  const [fullModalOpen, setFullModalOpen] = useState(false);
  const [lastSavedRecordId, setLastSavedRecordId] = useState<string | null>(null);
  /** DX/TX of this visit only — never preload the patient's historical tables. */
  const [composerDiagnosisRows, setComposerDiagnosisRows] = useState<PatientEhrDiagnosisRow[]>([]);
  const [composerTreatmentRows, setComposerTreatmentRows] = useState<PatientEhrTreatmentRow[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const evolutionRef = useRef<HTMLTextAreaElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const { openPanel, setDirty, requestOpen, closePanel, markCleanAndClose } =
    useDrappQuickPanel("evolucion");
  const researchProtocolsEnabled = useFeatureFlag(CLINICAL_RESEARCH_PROTOCOLS_FLAG);

  const {
    formRef,
    handleSubmit,
    handleFormKeyDown,
    loading: formLoading,
    error: formError,
    professionalId: formProfessionalId,
    consultationAt,
    setConsultationAt,
    chiefComplaint,
    setChiefComplaint,
    evolution,
    setEvolution,
    diagnoses,
    clinicalTreatments,
    treatmentMedications,
    indications,
    vitals,
    flushEvolutionDraft,
    saveIfDirty,
    professionalSignature,
    editingRecordId,
    autoSaveStatus,
    loadConsultationForEdit,
    startNewConsultation,
  } = useNuevaConsultaForm({
    patients: [patientRecord],
    professionals,
    templates,
    fallbackProfessionalId: defaultProfessionalId ?? undefined,
    workspace: {
      patientId: patient.id,
      appointmentId: appointmentId ?? undefined,
      professionalId: professionalId ?? defaultProfessionalId ?? undefined,
      onSaved: (recordId, silent, meta) => {
        const { createdAt, patch, consultation } = buildSavedEvolutionEntry(recordId, meta);
        setSelectedId(recordId);
        setActiveRecordId(recordId);
        setDayPrintAnchorIso(createdAt);
        patchClinicalRecord(recordId, patch);
        appendClinicalHistory({ consultations: [consultation] });
        setLastSavedRecordId(recordId);
        if (!silent) toast.success("Evolución guardada");
      },
      onClose: () => {},
    },
  });

  const activeProfessionalId =
    formProfessionalId || professionalId || defaultProfessionalId || "";

  const pendingLabel = useMemo(() => {
    const pro = professionals.find((p) => p.id === activeProfessionalId);
    return pro ? getProfessionalDisplayName(pro) : "Consulta en curso";
  }, [activeProfessionalId, professionals]);

  const pendingDateIso = useMemo(
    () => new Date(consultationAt).toISOString(),
    [consultationAt]
  );

  useEffect(() => {
    setDayPrintAnchorIso(pendingDateIso);
    setActiveRecordId(editingRecordId);
  }, [editingRecordId, pendingDateIso, setActiveRecordId, setDayPrintAnchorIso]);

  useEffect(() => {
    registerBeforePrint(async () => {
      await saveIfDirty({ silent: true });
    });
    return () => registerBeforePrint(null);
  }, [registerBeforePrint, saveIfDirty]);

  useEffect(() => {
    onRegisterFlushBeforeLeave?.(() => saveIfDirty({ silent: true }));
  }, [onRegisterFlushBeforeLeave, saveIfDirty]);

  const startFresh = useCallback(() => {
    startNewConsultation();
    setLastSavedRecordId(null);
    setComposerDiagnosisRows([]);
    setComposerTreatmentRows([]);
    requestOpen("evolucion");
  }, [requestOpen, startNewConsultation]);

  const {
    archivingRecord,
    deletingRecordId,
    uploadingFile,
    handleDeleteConsultationById,
    handleFileSelected,
  } = useDrappRecordActions({
    patientId: patient.id,
    editingRecordId,
    lastSavedRecordId,
    fileInputRef,
    removeClinicalRecord,
    startFresh,
  });

  const {
    quickSaving,
    handleSaveDiagnosis,
    handleSaveTreatment,
    handleSaveVitals,
    handleSaveFullConsulta,
  } = useDrappQuickSave({
    context: {
      patientId: patient.id,
      professionalId: activeProfessionalId,
      appointmentId,
      professionalName: pendingLabel,
      professionalSignature,
      consultationAt,
    },
    vitals,
    appendClinicalHistory,
    markCleanAndClose,
    setLastSavedRecordId,
    setComposerDiagnosisRows,
    setComposerTreatmentRows,
    onFullConsultaSaved: () => setFullModalOpen(false),
  });

  const handleFinalizeClick = useCallback(async () => {
    if (!onFinalize) return;
    const saved = await saveIfDirty({ silent: true });
    if (!saved) return;
    await onFinalize();
  }, [onFinalize, saveIfDirty]);

  const vitalsHistory = useMemo(() => {
    return sidebarList
      .filter((c) => c.category === "vitals" || /signos vitales/i.test(c.chief_complaint + c.evolution))
      .map((c) => ({
        id: c.id,
        created_at: c.created_at,
        text: patientEhrEvolutionBody(c) || c.evolution,
      }));
  }, [sidebarList]);

  return (
    <>
      <div className="sticky top-0 z-20 bg-[var(--card,#fff)]">
        <PatientEhrDemographics patient={patient} totalConsultations={sidebarList.length} />
      </div>
      <PatientEhrFiltersBar
        filters={filters}
        onToggleFilter={toggleFilter}
        totalConsultations={sidebarList.length}
        trailingActions={<PatientEhrPrintMenu triggerLabel="Imprimir historia" />}
      />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <DrappHistorySidebar
          sidebarList={sidebarList}
          diagnosisRows={diagnosisRows}
          treatmentRows={treatmentRows}
          search={sidebarSearch}
          onSearchChange={setSidebarSearch}
          pendingLabel={pendingLabel}
          pendingDateIso={pendingDateIso}
          editingRecordId={editingRecordId}
          archiving={archivingRecord}
          deletingRecordId={deletingRecordId}
          onEditConsultation={(c) => {
            loadConsultationForEdit(c);
            setComposerDiagnosisRows(diagnosisRows.filter((row) => row.recordId === c.id));
            setComposerTreatmentRows(treatmentRows.filter((row) => row.recordId === c.id));
            setLastSavedRecordId(c.id);
            requestOpen("evolucion");
            queueMicrotask(() => evolutionRef.current?.focus());
            toast.success("Evolución cargada para editar");
          }}
          onDeleteConsultation={(c) => void handleDeleteConsultationById(c.id)}
          onStartNew={startFresh}
          onCancelEdit={() =>
            void handleDeleteConsultationById(editingRecordId ?? "", { startNew: true })
          }
        />

        <main className="drapp-consulta-main flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--card,#fff)] p-3 text-[var(--foreground,#0f172a)] sm:p-4">
          <form
            id={EHR_NEW_CONSULT_FORM_ID}
            ref={formRef}
            onSubmit={handleSubmit}
            onKeyDown={handleFormKeyDown}
            className="flex min-h-0 flex-1 flex-col space-y-3"
          >
            <input type="hidden" name="patient_id" value={patient.id} />
            <input type="hidden" name="professional_id" value={formProfessionalId} />

            <section className="drapp-consulta-composer relative flex min-h-[min(70vh,640px)] flex-col overflow-hidden rounded-sm border border-[var(--border,#e8e0b8)]">
              <DrappComposerToolbar
                openPanel={openPanel}
                requestOpen={requestOpen}
                closePanel={closePanel}
                evolutionRef={evolutionRef}
                fileInputRef={fileInputRef}
                researchProtocolsEnabled={researchProtocolsEnabled}
                fullModalOpen={fullModalOpen}
                setFullModalOpen={setFullModalOpen}
                uploadingFile={uploadingFile}
                canIssue={canIssue}
                flushEvolutionDraft={flushEvolutionDraft}
                onOpenSheet={onOpenSheet}
                autoSaveStatus={autoSaveStatus}
                formLoading={formLoading}
                quickSaving={quickSaving}
                editingRecordId={editingRecordId}
                onFinalize={onFinalize}
                finalizing={finalizing}
                handleFinalizeClick={handleFinalizeClick}
              />

              {/* Evolution always fills the composer; tools open as overlays from the buttons. */}
              <DrappEvolutionEditor
                evolutionRef={evolutionRef}
                dateInputRef={dateInputRef}
                chiefComplaint={chiefComplaint}
                setChiefComplaint={setChiefComplaint}
                evolution={evolution}
                setEvolution={setEvolution}
                consultationAt={consultationAt}
                setConsultationAt={setConsultationAt}
              />

              <DrappQuickPanelOverlay
                openPanel={openPanel}
                quickSaving={quickSaving}
                setDirty={setDirty}
                closePanel={closePanel}
                handleSaveDiagnosis={handleSaveDiagnosis}
                handleSaveTreatment={handleSaveTreatment}
                handleSaveVitals={handleSaveVitals}
                onInsertProtocol={(text) => {
                  const trimmed = evolution.trim();
                  setEvolution(trimmed ? `${trimmed}\n\n${text}` : text);
                  requestOpen("evolucion");
                  queueMicrotask(() => evolutionRef.current?.focus());
                  toast.success("Protocolo insertado en evolución");
                }}
              />
            </section>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf,image/jpeg,.jpg,.jpeg,image/png,.png"
              className="hidden"
              onChange={(e) => void handleFileSelected(e.target.files)}
            />

            {/* Keep structured fields in form state for draft "Guardar" without showing heavy UI */}
            <div className="hidden" aria-hidden>
              <input type="hidden" name="diagnosis" value="" />
              <textarea name="indications" value={indications} readOnly tabIndex={-1} />
              <textarea name="vitals" value={vitals} readOnly tabIndex={-1} />
            </div>

            {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
          </form>

          <div className="drapp-consulta-tables mt-4 space-y-3">
            <PatientEhrClinicalTables
              patientId={patient.id}
              diagnosisRows={filters.diagnostics ? composerDiagnosisRows : []}
              treatmentRows={filters.treatments ? composerTreatmentRows : []}
              showDiagnostics={filters.diagnostics}
              showTreatments={filters.treatments}
              stacked
            />
            {filters.vitals ? <DrappVitalsHistory items={vitalsHistory} /> : null}
          </div>
        </main>
      </div>

      <DrappConsultaFullModal
        open={fullModalOpen}
        patient={patient}
        saving={quickSaving}
        initial={{
          chiefComplaint,
          evolution,
          diagnoses,
          clinicalTreatments,
          medications: treatmentMedications,
          indications,
        }}
        onClose={() => setFullModalOpen(false)}
        onSave={handleSaveFullConsulta}
      />
    </>
  );
}

export function DrappConsultaWorkspace(props: Props) {
  const {
    consultations,
    diagnosisRows,
    treatmentRows,
    attachments,
    patient,
    clinicalRecordsPagination,
    professionals,
    headerSlot,
    onRegisterFlushBeforeLeave,
    ...rest
  } = props;

  return (
    <PatientEhrStateProvider
      consultations={consultations}
      attachments={attachments}
      patient={patient}
      diagnosisRows={diagnosisRows}
      treatmentRows={treatmentRows}
      patientId={patient.id}
      clinicalRecordsPagination={clinicalRecordsPagination}
      professionals={professionals}
    >
      {headerSlot ? <div className="mb-3">{headerSlot}</div> : null}
      <PatientEhrShellFrame>
        <div className="drapp-consulta-shell flex min-h-[min(85vh,56rem)] flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] shadow-sm">
          <DrappConsultaWorkspaceInner
            key={`${patient.id}:${rest.appointmentId ?? ""}`}
            {...rest}
            onRegisterFlushBeforeLeave={onRegisterFlushBeforeLeave}
            patient={patient}
            professionals={professionals}
          />
        </div>
      </PatientEhrShellFrame>
    </PatientEhrStateProvider>
  );
}
