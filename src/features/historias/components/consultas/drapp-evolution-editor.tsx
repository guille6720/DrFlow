"use client";

import { CalendarDays } from "lucide-react";
import type { RefObject } from "react";

import { Textarea } from "@/components/ui/textarea";

type Props = {
  evolutionRef: RefObject<HTMLTextAreaElement | null>;
  dateInputRef: RefObject<HTMLInputElement | null>;
  chiefComplaint: string;
  setChiefComplaint: (value: string) => void;
  evolution: string;
  setEvolution: (value: string) => void;
  consultationAt: string;
  setConsultationAt: (value: string) => void;
};

function formatConsultationDateLabel(value: string): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Motivo + evolución + fecha de la consulta: la superficie principal del compositor. */
export function DrappEvolutionEditor({
  evolutionRef,
  dateInputRef,
  chiefComplaint,
  setChiefComplaint,
  evolution,
  setEvolution,
  consultationAt,
  setConsultationAt,
}: Props) {
  return (
        <div className="drapp-consulta-evolution flex min-h-0 flex-1 flex-col space-y-2 p-3">
          <Textarea
            name="chief_complaint"
            label="Motivo de consulta"
            rows={2}
            voiceInput
            value={chiefComplaint}
            onChange={(e) => setChiefComplaint(e.target.value)}
            placeholder="Motivo de la consulta…"
            className="drapp-consulta-evolution-input shrink-0 border-[var(--input,#e8d98a)] bg-transparent text-[var(--foreground,#0f172a)]"
          />
          <Textarea
            ref={evolutionRef}
            name="evolution"
            label="Evolución"
            required
            rows={16}
            grow
            voiceInput
            value={evolution}
            onChange={(e) => setEvolution(e.target.value)}
            placeholder="Escribe aquí la evolución"
            className="drapp-consulta-evolution-input min-h-[min(52vh,420px)] border-[var(--input,#e8d98a)] bg-transparent text-[14px] leading-relaxed text-[var(--foreground,#0f172a)]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-[var(--foreground,#0f172a)]">
              <CalendarDays className="h-4 w-4 text-[var(--primary,#0F4C5C)]" aria-hidden />
              <span className="font-medium text-[var(--primary,#0F4C5C)]">
                {formatConsultationDateLabel(consultationAt)}
              </span>
              <input
                ref={dateInputRef}
                type="datetime-local"
                value={consultationAt}
                onChange={(e) => setConsultationAt(e.target.value)}
                className="sr-only"
                tabIndex={-1}
              />
              <button
                type="button"
                className="text-[12px] text-slate-500 underline-offset-2 hover:underline"
                onClick={() =>
                  dateInputRef.current?.showPicker?.() ?? dateInputRef.current?.click()
                }
              >
                Cambiar
              </button>
            </label>
          </div>
        </div>
  );
}
