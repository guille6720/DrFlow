"use client";

import {
  PrescriptionFormSection,
  PrescriptionReadonlyField,
} from "@/features/recetas/components/recetas/prescription-form-section";
import {
  type PrescriptionWizardProfessional,
  type PrescriptionWizardState,
  professionalLicense,
  specialtyLabel,
} from "@/features/recetas/components/recetas/prescription-wizard-shared";
import type { PrescriptionWizardPatient } from "@/features/recetas/hooks/use-prescription-wizard";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { coverageOptionsForClinic, isPamiCoverage } from "@/lib/constants/coverages";
import { getProfessionalDisplayName } from "@/lib/utils/professional";

type Props = {
  wizard: PrescriptionWizardState;
  professionals: PrescriptionWizardProfessional[];
  clinic?: { name: string; address?: string | null; phone?: string | null };
  patient?: PrescriptionWizardPatient | null;
  patientDisplay: string | null;
  patientAddress?: string | null;
  patientPhone?: string | null;
  todayLabel: string;
};

/** Paso 1: profesional, paciente y cobertura de la receta. */
export function PrescriptionWizardStepData({
  wizard,
  professionals,
  clinic,
  patient,
  patientDisplay,
  patientAddress,
  patientPhone,
  todayLabel,
}: Props) {
  const {
    professionalId,
    setProfessionalId,
    selectedProfessional,
    effectivePatientInsurance,
    affiliateLabel,
    insuranceNumber,
    setInsuranceNumber,
    insurancePlan,
    setInsurancePlan,
    coverageInfoMessages,
    prescriptionType,
    setPrescriptionType,
    setPatientInsurance,
    insuranceLocked,
    authoritativeCoverageKind,
    planOptions,
    validityDays,
    setValidityDays,
  } = wizard;
  const coverageOptions = coverageOptionsForClinic(null, effectivePatientInsurance);

  return (
    <div className="space-y-4">
      <PrescriptionFormSection title="Profesional">
        <Select
          label="Profesional prescriptor"
          required
          value={professionalId}
          onChange={(e) => setProfessionalId(e.target.value)}
          options={professionals.map((p) => ({
            value: p.id,
            label: `${getProfessionalDisplayName(p)}${
              professionalLicense(p) ? ` — Mat. ${professionalLicense(p)}` : ""
            }`,
          }))}
          placeholder="Seleccionar"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <PrescriptionReadonlyField
            label="Nombre"
            value={
              selectedProfessional ? getProfessionalDisplayName(selectedProfessional) : null
            }
          />
          <PrescriptionReadonlyField
            label="Especialidad"
            value={
              selectedProfessional
                ? specialtyLabel(selectedProfessional.specialties)
                : null
            }
          />
          <PrescriptionReadonlyField
            label="Matrícula"
            value={selectedProfessional ? professionalLicense(selectedProfessional) : null}
          />
          <PrescriptionReadonlyField label="Institución" value={clinic?.name} />
        </div>
        {clinic?.address || clinic?.phone ? (
          <p className="text-xs text-slate-600">
            {[clinic.address, clinic.phone].filter(Boolean).join(" · ")}
          </p>
        ) : null}
      </PrescriptionFormSection>

      <PrescriptionFormSection title="Paciente">
        <div className="grid gap-4 sm:grid-cols-2">
          <PrescriptionReadonlyField label="Nombre y apellido" value={patientDisplay} />
          <PrescriptionReadonlyField label="DNI" value={patient?.document_number} />
          <PrescriptionReadonlyField
            label="Cobertura"
            value={effectivePatientInsurance || "Particular"}
          />
          <PrescriptionReadonlyField label={affiliateLabel} value={insuranceNumber} />
          <PrescriptionReadonlyField label="Plan" value={insurancePlan} />
          <PrescriptionReadonlyField label="Dirección" value={patientAddress} />
          <PrescriptionReadonlyField label="Teléfono" value={patientPhone} />
        </div>
        {isPamiCoverage(effectivePatientInsurance) ? (
          <p className="text-xs font-medium text-teal-800">Cobertura PAMI detectada</p>
        ) : null}
      </PrescriptionFormSection>

      <PrescriptionFormSection title="Receta — cobertura">
        {coverageInfoMessages.length > 0 ? (
          <ul className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
            {coverageInfoMessages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <PrescriptionReadonlyField label="Fecha" value={todayLabel} />
          <Select
            label="Tipo de receta"
            required
            value={prescriptionType}
            onChange={(e) => setPrescriptionType(e.target.value as typeof prescriptionType)}
            options={[
              { value: "ambulatoria", label: "Ambulatoria" },
              { value: "cronica", label: "Crónica / prolongada" },
              { value: "duplicado", label: "Duplicado (psicotrópicos)" },
            ]}
          />
          <Select
            label="Cobertura"
            value={effectivePatientInsurance}
            onChange={(e) => setPatientInsurance(e.target.value)}
            options={coverageOptions.map((c) => ({ value: c, label: c }))}
            disabled={insuranceLocked}
          />
          <Input
            label={affiliateLabel}
            value={insuranceNumber}
            onChange={(e) => setInsuranceNumber(e.target.value)}
            placeholder={authoritativeCoverageKind === "PAMI" ? "N° beneficio" : "N° afiliado"}
          />
          {planOptions.length > 0 ? (
            <Select
              label="Plan"
              value={insurancePlan}
              onChange={(e) => setInsurancePlan(e.target.value)}
              options={planOptions.map((p) => ({ value: p, label: p }))}
            />
          ) : (
            <Input
              label="Plan"
              value={insurancePlan}
              onChange={(e) => setInsurancePlan(e.target.value)}
            />
          )}
          <Input
            label="Vigencia (días)"
            type="number"
            min={1}
            max={365}
            value={validityDays}
            onChange={(e) => setValidityDays(Number(e.target.value) || 30)}
          />
        </div>
        {insuranceLocked ? (
          <p className="text-xs text-slate-600">
            La cobertura se toma del legajo del paciente y no puede modificarse en la receta.
          </p>
        ) : null}
      </PrescriptionFormSection>
    </div>
  );
}
