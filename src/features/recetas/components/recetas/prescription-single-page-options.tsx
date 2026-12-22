"use client";

import type { ReactNode } from "react";

export type CopyMode = "none" | "duplicate" | "triplicate";
export type PageSize = "A4" | "A5";

function OptionToggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        {label}
        {description ? (
          <span className="mt-0.5 block text-xs font-normal text-slate-500">{description}</span>
        ) : null}
      </span>
    </label>
  );
}

function CopyPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "rounded-full border border-teal-600 bg-teal-600 px-4 py-1.5 text-sm font-medium text-white"
          : "rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
      }
    >
      {children}
    </button>
  );
}

type Props = {
  handwrittenSignature: boolean;
  setHandwrittenSignature: (value: boolean) => void;
  digitalSignature: boolean;
  setDigitalSignature: (value: boolean) => void;
  includeLogo: boolean;
  setIncludeLogo: (value: boolean) => void;
  copyMode: CopyMode;
  applyCopyMode: (mode: CopyMode) => void;
  pageSize: PageSize;
  setPageSize: (size: PageSize) => void;
  hivFlag: boolean;
  setHivFlag: (value: boolean) => void;
};

/** Opciones de impresión: firmas, logo, copias, tamaño de hoja y marca HIV. */
export function PrescriptionSinglePageOptions({
  handwrittenSignature,
  setHandwrittenSignature,
  digitalSignature,
  setDigitalSignature,
  includeLogo,
  setIncludeLogo,
  copyMode,
  applyCopyMode,
  pageSize,
  setPageSize,
  hivFlag,
  setHivFlag,
}: Props) {
  return (
    <>
      <div className="space-y-2">
        <OptionToggle
          checked={handwrittenSignature}
          onChange={setHandwrittenSignature}
          label="Firma manuscrita"
        />
        <OptionToggle
          checked={digitalSignature}
          onChange={setDigitalSignature}
          label="Adjuntar firma digital (opcional)"
        />
        <OptionToggle
          checked={includeLogo}
          onChange={setIncludeLogo}
          label="Incluir logo"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CopyPill active={copyMode === "none"} onClick={() => applyCopyMode("none")}>
          Sin copia
        </CopyPill>
        <CopyPill active={copyMode === "duplicate"} onClick={() => applyCopyMode("duplicate")}>
          Duplicado
        </CopyPill>
        <CopyPill active={copyMode === "triplicate"} onClick={() => applyCopyMode("triplicate")}>
          Triplicado
        </CopyPill>
        <span className="mx-1 hidden h-6 w-px bg-slate-300 sm:inline-block" aria-hidden />
        <CopyPill active={pageSize === "A4"} onClick={() => setPageSize("A4")}>
          A4
        </CopyPill>
        <CopyPill active={pageSize === "A5"} onClick={() => setPageSize("A5")}>
          A5
        </CopyPill>
        <label className="ml-1 inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300"
            checked={hivFlag}
            onChange={(e) => setHivFlag(e.target.checked)}
          />
          HIV
        </label>
      </div>
    </>
  );
}
