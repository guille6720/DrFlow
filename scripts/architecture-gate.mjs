/**
 * Architecture gate — component size, UI/service separation.
 * Usage: node scripts/architecture-gate.mjs
 */
import { existsSync } from "fs";
import { sep } from "path";

import { failGate, lineCount, passGate, readSource, rel, SRC_ROOT, walkComponentFiles, walkDir } from "./lib/quality-scan.mjs";

const MAX_COMPONENT_LINES = 350;
const WARN_COMPONENT_LINES = 200;
const STABILIZATION_COMPONENT_LINES = 200;

/**
 * Legacy monoliths over the max, frozen at their current size (ratchet).
 * They may shrink but never grow; lower the cap whenever one is split.
 */
const COMPONENT_SIZE_CAPS = new Map([
  ["src/core/components/landing/drflow-home-landing.tsx", 553],
  ["src/features/pacientes/components/pacientes/patient-search-combobox.tsx", 415],
  ["src/features/turnos/components/turnos-nuevo-wizard.tsx", 940],
  ["src/core/components/superadmin/manual/manual-section-bodies.tsx", 410],
  ["src/features/agenda/components/agenda/calendar-grid.tsx", 411],
  ["src/features/configuracion/components/configuracion/clinic-plan-panel.tsx", 353],
  ["src/features/historias/components/consultas/drapp-consulta-workspace.tsx", 1070],
  ["src/features/historias/components/historias/clinical-templates-manager.tsx", 411],
  ["src/features/historias/components/historias/clinical-treatment-autocomplete.tsx", 521],
  ["src/features/historias/components/historias/diagnosis-autocomplete.tsx", 440],
  ["src/features/historias/components/historias/medication-autocomplete.tsx", 866],
  ["src/features/ia/components/clinical-workflow/gemini-workspace.tsx", 501],
  ["src/features/profesionales/components/profesionales/professional-renapdis-section.tsx", 351],
  ["src/features/recetas/components/recetas/prescription-single-page-form.tsx", 550],
  ["src/features/recetas/components/recetas/prescription-wizard.tsx", 573],
]);

function scanComponents() {
  const violations = [];
  const warnings = [];

  for (const filePath of walkComponentFiles(".tsx")) {
    const r = rel(filePath);
    const lines = lineCount(filePath);
    const content = readSource(filePath);

    if (lines > MAX_COMPONENT_LINES) {
      const cap = COMPONENT_SIZE_CAPS.get(r);
      if (cap != null && lines > cap) {
        violations.push(`${r} — ${lines} lines (frozen cap ${cap}; must not grow — split component)`);
      } else if (cap != null) {
        warnings.push(`${r} — ${lines} lines (frozen legacy monolith; target ≤${MAX_COMPONENT_LINES})`);
      } else {
        violations.push(`${r} — ${lines} lines (max ${MAX_COMPONENT_LINES})`);
      }
    } else if (lines > WARN_COMPONENT_LINES) {
      warnings.push(`${r} — ${lines} lines (stabilization target ≤${STABILIZATION_COMPONENT_LINES})`);
    }

    if (/export async function/.test(content) && /^["']use client["']/.test(content.trimStart())) {
      violations.push(`${r} — async server function in client UI component file`);
    }

    const isClient = /^["']use client["']/.test(content.trimStart());
    if (isClient) {
      if (/@\/lib\/supabase\/server/.test(content)) {
        violations.push(`${r} — server Supabase client imported in client component`);
      }
      if (/createAdminClient\s*\(/.test(content)) {
        violations.push(`${r} — admin client in client UI (move to lib/actions or lib/server)`);
      }
    }

    if (
      (r.startsWith("src/components/ui/") ||
        r.startsWith("src/core/components/") ||
        r.startsWith("src/features/")) &&
      /\.from\s*\([^)]+\)\s*\.\s*(insert|update|delete|upsert)\s*\(/.test(content)
    ) {
      violations.push(`${r} — Supabase mutation in UI component (use server action)`);
    }
  }

  return { violations, warnings };
}

function scanBusinessLogicInUi() {
  const violations = [];

  for (const filePath of walkComponentFiles(".tsx")) {
    const r = rel(filePath);
    const content = readSource(filePath);

      if (/createAdminClient\s*\(/.test(content) && !/^["']use client["']/.test(content.trimStart())) {
        violations.push(`${r} — admin client in UI (move to lib/actions or lib/server)`);
      }

      if (/\.rpc\s*\(\s*["'][a-z_]+["']/.test(content) && !r.includes("-client.tsx")) {
        violations.push(`${r} — RPC call in UI component (use server action or hook)`);
      }
  }

  return violations;
}

function scanHooks() {
  const violations = [];
  const warnings = [];
  const hookDirs = [
    `${SRC_ROOT}/lib/hooks`,
    `${SRC_ROOT}/core/hooks`,
  ];
  for (const featureDir of walkDir(`${SRC_ROOT}/features`)) {
    if (featureDir.endsWith(`${sep}hooks`)) hookDirs.push(featureDir);
  }
  const HOOK_STABILIZATION_MAX = 150;
  const HOOK_HARD_MAX = 280;

  for (const hooksDir of hookDirs) {
    if (!existsSync(hooksDir)) continue;
    for (const filePath of walkDir(hooksDir)) {
      if (!filePath.endsWith(".ts")) continue;
      const r = rel(filePath);
      const content = readSource(filePath);
      if (content.startsWith("/** @deprecated")) continue;
      const lines = lineCount(filePath);

      if (lines > HOOK_HARD_MAX) {
        violations.push(`${r} — ${lines} lines (hook max ${HOOK_HARD_MAX} — split by concern)`);
      } else if (lines > HOOK_STABILIZATION_MAX) {
        warnings.push(`${r} — ${lines} lines (stabilization target ≤${HOOK_STABILIZATION_MAX})`);
      }

      if (/@\/(lib|core)\/supabase\/server/.test(content)) {
        violations.push(`${r} — server Supabase client in client hook`);
      }
    }
  }

  return { violations, warnings };
}

function main() {
  console.log("\n🏗 DrFlow — Architecture gate\n");

  const { violations: sizeViolations, warnings } = scanComponents();
  const logicViolations = scanBusinessLogicInUi();
  const { violations: hookViolations, warnings: hookWarnings } = scanHooks();
  const violations = [...sizeViolations, ...logicViolations, ...hookViolations];
  const allWarnings = [...warnings, ...hookWarnings];

  if (allWarnings.length) {
    console.log("⚠ Stabilization debt (refactor recommended):");
    for (const w of allWarnings) console.log(`   ${w}`);
    console.log("");
  }

  if (violations.length) {
    failGate("Architecture gate failed", violations);
  }

  passGate("Architecture gate OK", [
    `Component max ${MAX_COMPONENT_LINES} lines enforced`,
    `Hook max 280 lines enforced`,
    `${allWarnings.length} file(s) above stabilization targets (200/150 lines)`,
  ]);
}

main();
