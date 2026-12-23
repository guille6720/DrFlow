import { describe, expect, it } from "vitest";

import { consentCookie, contactEventForHref, isMeasuredPage, isMeasurementConfigured, readConsent } from "@/core/measurement/measurement";

describe("medición del sitio público", () => {
  it("queda apagada sin identificadores", () => {
    expect(isMeasurementConfigured()).toBe(false);
  });

  it("solo mide páginas públicas", () => {
    for (const path of ["/", "/probar", "/planes", "/register", "/onboarding"]) expect(isMeasuredPage(path), path).toBe(true);
    for (const path of ["/dashboard", "/pacientes/1", "/portal/mi-clinica", "/solicitar-turno/mi-clinica", "/historias", "/login"]) expect(isMeasuredPage(path), path).toBe(false);
  });

  it("exige una elección explícita", () => {
    expect(readConsent("")).toBeNull();
    expect(readConsent("otra=1; opusorg_medicion=si")).toBe("si");
    expect(readConsent("opusorg_medicion=no")).toBe("no");
    expect(readConsent("opusorg_medicion=1")).toBeNull();
  });

  it("comparte la elección solo entre los sitios de opusorg.com", () => {
    expect(consentCookie("si", "www.opusorg.com")).toContain("domain=.opusorg.com");
    expect(consentCookie("si", "opusorg.com.ejemplo.net")).not.toContain("domain=");
  });

  it("reconoce los enlaces de contacto", () => {
    expect(contactEventForHref("https://wa.me/5491154248796?text=Hola")).toBe("contacto_whatsapp");
    expect(contactEventForHref("mailto:soporte@opusorg.com")).toBe("contacto_email");
    expect(contactEventForHref("/register")).toBeNull();
  });
});
