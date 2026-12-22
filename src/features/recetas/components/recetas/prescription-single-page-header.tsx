"use client";

import { useState } from "react";

import {
  type PrescriptionWizardProfessional,
  type PrescriptionWizardState,
  professionalLicense,
  specialtyLabel,
} from "@/features/recetas/components/recetas/prescription-wizard-shared";
import type { PrescriptionWizardPatient } from "@/features/recetas/hooks/use-prescription-wizard";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { insuranceNumberLabel, isPamiCoverage } from "@/lib/constants/coverages";
import { getProfessionalDisplayName } from "@/lib/utils/professional";

type Props = {
  wizard: PrescriptionWizardState;
  professionals: PrescriptionWizardProfessional[];
  clinic?: { name: string; address?: string | null; phone?: string | null };
  patient?: PrescriptionWizardPatient | null;
  patientAddress?: string | null;
  patientPhone?: string | null;
};

/** Encabezado de la receta: profesional (licencia) y datos del paciente/cobertura editables. */
export function PrescriptionSinglePageHeader({
  wizard,
  professionals,
  clinic,
  patient,
  patientAddress,
  patientPhone,
}: Props) {
  const {
    professionalId,
    setProfessionalId,
    selectedProfessional,
    effectivePatientInsurance,
    insuranceNumber,
    setInsuranceNumber,
    insurancePlan,
    setInsurancePlan,
  } = wizard;
  const [editPatient, setEditPatient] = useState(false);
  const patientDisplay = patient ? `${patient.last_name}, ${patient.first_name}` : "—";
  const affiliateLabel = insuranceNumberLabel(effectivePatientInsurance || null);

  return (
    <>
      <header className="rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-[180px] flex-1">
            <p className="text-base font-semibold text-slate-900">
              {selectedProfessional ? getProfessionalDisplayName(selectedProfessional) : "Profesional"}
            </p>
            <p className="text-sm text-slate-600">
              Especialidad: {selectedProfessional ? specialtyLabel(selectedProfessional.specialties) ?? "—" : "—"}
            </p>
          </div>
          <div className="min-w-[160px] flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">Licencia</label>
            <div className="relative">
              <Select
                value={professionalId}
                onChange={(e) => setProfessionalId(e.target.value)}
                options={professionals.map((p) => ({
                  value: p.id,
                  label: professionalLicense(p)
                    ? `MN ${professionalLicense(p)}`
                    : getProfessionalDisplayName(p),
                }))}
                placeholder="Seleccionar"
              />
            </div>
          </div>
          <div className="min-w-[180px] flex-1 text-sm text-slate-600">
            <span className="font-medium text-slate-700">Dirección:</span>{" "}
            {clinic?.address?.trim() || "—"}
          </div>
        </div>
      </header>

      <section className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1 text-sm">
            <p className="text-base font-semibold lowercase text-slate-900">{patientDisplay}</p>
            <p className="text-slate-700">
              <span className="font-medium">DNI:</span> {patient?.document_number ?? "—"}
            </p>
            <p className="text-slate-700">
              <span className="font-medium">Cobertura:</span>{" "}
              {effectivePatientInsurance || "Particular"}
              {insuranceNumber ? ` #${insuranceNumber}` : ""}
            </p>
            <p className="text-slate-700">
              <span className="font-medium">Dirección:</span> {patientAddress?.trim() || "—"}
            </p>
            {patientPhone ? (
              <p className="text-slate-700">
                <span className="font-medium">Teléfono:</span> {patientPhone}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="shrink-0 text-sm font-semibold text-blue-600 hover:text-blue-700"
            onClick={() => setEditPatient((v) => !v)}
          >
            {editPatient ? "Listo" : "Editar"}
          </button>
        </div>
        {editPatient ? (
          <div className="mt-3 grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
            <Input
              label={affiliateLabel}
              value={insuranceNumber}
              onChange={(e) => setInsuranceNumber(e.target.value)}
            />
            <Input
              label="Plan"
              value={insurancePlan}
              onChange={(e) => setInsurancePlan(e.target.value)}
            />
          </div>
        ) : null}
        {isPamiCoverage(effectivePatientInsurance) ? (
          <p className="mt-2 text-xs font-medium text-teal-800">Cobertura PAMI detectada</p>
        ) : null}
      </section>
    </>
  );
}
