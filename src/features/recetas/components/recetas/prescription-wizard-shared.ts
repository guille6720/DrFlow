import type { usePrescriptionWizard } from "@/features/recetas/hooks/use-prescription-wizard";

export interface PrescriptionWizardProfessional {
  id: string;
  license_number?: string | null;
  license_national?: string | null;
  license_provincial?: string | null;
  display_name?: string | null;
  profiles?: { full_name: string } | null;
  specialties?: { name: string } | { name: string }[] | null;
}

/** Estado completo del asistente (lo que devuelve usePrescriptionWizard). */
export type PrescriptionWizardState = ReturnType<typeof usePrescriptionWizard>;

export function professionalLicense(professional: PrescriptionWizardProfessional): string {
  return (
    professional.license_number?.trim() ||
    professional.license_national?.trim() ||
    professional.license_provincial?.trim() ||
    ""
  );
}

export function specialtyLabel(
  specialties: PrescriptionWizardProfessional["specialties"]
): string | null {
  if (!specialties) return null;
  if (Array.isArray(specialties)) return specialties[0]?.name ?? null;
  return specialties.name ?? null;
}
