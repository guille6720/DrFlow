import { redirect } from "next/navigation";

import { getDashboardPageContext } from "@/core/auth/dashboard-page";
import { Header } from "@/core/components/layout/header";
import { hasPermission } from "@/core/permissions/roles";
import { createClient } from "@/core/supabase/server";

import { isFeatureFlagEnabled } from "@/features/flags/lib/resolve";
import { StudyFollowupView } from "@/features/recetas/components/recetas/study-followup-view";
import { loadStudyFollowupsPage } from "@/features/recetas/server/load-study-followups-page";
import { parseStudyFollowupTab } from "@/features/recetas/utils/study-followup";

import { loadClinicFeatures } from "@/lib/server/load-clinic-feature-flags";

export default async function EstudiosPedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string }>;
}) {
  const [{ vista }, ctx] = await Promise.all([searchParams, getDashboardPageContext()]);
  const { clinicId, role, isSuperadmin, permissionOverrides, clinics, profile } = ctx;

  if (
    !clinicId ||
    !hasPermission(role, "issuePrescriptions", isSuperadmin, permissionOverrides)
  ) {
    redirect("/dashboard");
  }

  const supabase = await createClient();
  const features = await loadClinicFeatures(supabase, clinicId);
  if (!isFeatureFlagEnabled(features, "study_followup")) redirect("/dashboard");

  const data = await loadStudyFollowupsPage(supabase, clinicId);

  return (
    <>
      <Header
        title="Estudios pedidos"
        clinics={clinics}
        role={role}
        userName={profile?.full_name}
        isSuperadmin={isSuperadmin}
      />
      <div className="p-4">
        {data.ok ? (
          <StudyFollowupView
            tab={parseStudyFollowupTab(vista)}
            groups={data.groups}
            overdue={data.overdue}
            recovered={data.recovered}
            truncated={data.truncated}
            clinic={data.clinic}
          />
        ) : (
          <p role="alert" className="text-sm text-red-600">
            No pudimos cargar los estudios. Actualizá la página en unos minutos.
          </p>
        )}
      </div>
    </>
  );
}
