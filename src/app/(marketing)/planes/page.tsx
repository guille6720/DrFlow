import type { Metadata } from "next";

import { getSession } from "@/core/auth/session.server";
import { isMercadoPagoConfigured } from "@/core/billing/mercadopago";
import {
  formatWhatsAppDisplay,
  getSalesContactEmail,
  getSalesWhatsAppPhone,
  TRIAL_DAYS_INCLUDED,
} from "@/core/billing/plans";
import { GeriatricsPricingSection } from "@/core/components/landing/geriatrics-pricing-section";
import { MarketingFooter } from "@/core/components/landing/marketing-footer";
import { MarketingHeader } from "@/core/components/landing/marketing-header";
import { PlansModuleNotice } from "@/core/components/landing/plans-module-notice";
import { PlansPricingSection } from "@/core/components/landing/plans-pricing-section";
import { getPublicSiteUrl } from "@/core/supabase/env";

import { buildWhatsAppUrl } from "@/shared/utils/whatsapp";

import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Planes y precios | NexClinic",
  description:
    `Planes NexClinic Essential y Pro. Prueba ${TRIAL_DAYS_INCLUDED} días gratis. Agenda, HC, órdenes PAMI y app paciente.`,
  openGraph: {
    title: "Planes NexClinic — Essential y Pro",
    url: `${getPublicSiteUrl()}/planes`,
    siteName: "NexClinic",
    locale: "es_AR",
    type: "website",
  },
};

export default async function PlanesPage({
  searchParams,
}: {
  searchParams: Promise<{ modulo?: string }>;
}) {
  const salesEmail = getSalesContactEmail();
  const phone = getSalesWhatsAppPhone();
  const session = await getSession();
  const { modulo } = await searchParams;
  const mercadoPagoEnabled = isMercadoPagoConfigured();
  const salesWhatsAppHref =
    phone && buildWhatsAppUrl(phone, "Hola, quiero consultar planes NexClinic.")
      ? buildWhatsAppUrl(phone, "Hola, quiero consultar planes NexClinic.")
      : null;

  return (
    <div className="min-h-screen drflow-marketing drflow-marketing-site">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="mb-10 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/register?trial=10" size="lg">
            Empezar prueba gratis
          </ButtonLink>
          <ButtonLink href={`mailto:${salesEmail}?subject=Consulta%20planes%20NexClinic`} variant="outline" size="lg">
            Escribinos
          </ButtonLink>
        </div>
        {modulo ? <PlansModuleNotice featureKey={modulo} /> : null}
        <PlansPricingSection
          mercadoPagoEnabled={mercadoPagoEnabled}
          isAuthenticated={Boolean(session)}
        />
        <div className="mt-16">
          <GeriatricsPricingSection />
        </div>
        <p className="mt-10 text-center text-xs text-slate-500">
          Consultas comerciales:{" "}
          <a href={`mailto:${salesEmail}`} className="text-teal-700 underline underline-offset-2">
            {salesEmail}
          </a>
          {phone && salesWhatsAppHref ? (
            <>
              {" · "}
              <a
                href={salesWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-700 underline underline-offset-2"
              >
                WhatsApp {formatWhatsAppDisplay(phone)}
              </a>
            </>
          ) : null}
          {" · "}
          {TRIAL_DAYS_INCLUDED} días de prueba sin tarjeta
        </p>
      </main>
      <MarketingFooter />
    </div>
  );
}
