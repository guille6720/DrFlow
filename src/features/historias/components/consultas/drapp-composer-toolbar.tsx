"use client";

import { CheckCircle2 } from "lucide-react";
import type { RefObject } from "react";

import { cn } from "@/shared/utils/cn";

import { DrappActionLink } from "@/features/historias/components/consultas/drapp-action-link";
import type { DrappQuickPanelId } from "@/features/historias/components/consultas/use-drapp-quick-panel";

type Props = {
  openPanel: DrappQuickPanelId;
  requestOpen: (panel: DrappQuickPanelId) => void;
  closePanel: () => boolean;
  evolutionRef: RefObject<HTMLTextAreaElement | null>;
  fileInputRef: RefObject<HTMLInputElement | null>;
  researchProtocolsEnabled: boolean;
  fullModalOpen: boolean;
  setFullModalOpen: (open: boolean) => void;
  uploadingFile: boolean;
  canIssue: boolean;
  flushEvolutionDraft: () => void;
  onOpenSheet?: (sheet: "receta" | "orden" | "archivo") => void;
  autoSaveStatus: "idle" | "saving" | "saved" | "error";
  formLoading: boolean;
  quickSaving: boolean;
  editingRecordId: string | null;
  onFinalize?: () => void | Promise<void>;
  finalizing: boolean;
  handleFinalizeClick: () => Promise<void>;
};

/** Barra de acciones del compositor (paneles rápidos, receta/orden, guardar, finalizar). */
export function DrappComposerToolbar({
  openPanel,
  requestOpen,
  closePanel,
  evolutionRef,
  fileInputRef,
  researchProtocolsEnabled,
  fullModalOpen,
  setFullModalOpen,
  uploadingFile,
  canIssue,
  flushEvolutionDraft,
  onOpenSheet,
  autoSaveStatus,
  formLoading,
  quickSaving,
  editingRecordId,
  onFinalize,
  finalizing,
  handleFinalizeClick,
}: Props) {
  return (
        <div className="drapp-consulta-actions flex flex-wrap items-center gap-1 border-b border-[var(--border,#efe6b8)] px-2 py-1.5">
          <DrappActionLink
            active={openPanel === "evolucion" || openPanel === null}
            onClick={() => {
              requestOpen("evolucion");
              queueMicrotask(() => evolutionRef.current?.focus());
            }}
          >
            Evolución
          </DrappActionLink>
          <DrappActionLink
            active={openPanel === "diagnostico"}
            onClick={() => requestOpen("diagnostico")}
          >
            Diagnóstico
          </DrappActionLink>
          <DrappActionLink
            active={openPanel === "tratamiento"}
            onClick={() => requestOpen("tratamiento")}
          >
            Tratamiento
          </DrappActionLink>
          <DrappActionLink
            active={openPanel === "vitales"}
            onClick={() => requestOpen("vitales")}
            showPlus={false}
          >
            Signos vitales
          </DrappActionLink>
          {researchProtocolsEnabled ? (
            <DrappActionLink
              active={openPanel === "protocolos"}
              onClick={() => requestOpen("protocolos")}
              showPlus={false}
            >
              Protocolos
            </DrappActionLink>
          ) : null}
          <DrappActionLink
            active={fullModalOpen}
            onClick={() => {
              if (openPanel && openPanel !== "evolucion") {
                if (!closePanel()) return;
              }
              setFullModalOpen(true);
            }}
            showPlus={false}
          >
            Notas/Consulta
          </DrappActionLink>
          <DrappActionLink
            disabled={uploadingFile}
            onClick={() => fileInputRef.current?.click()}
            showPlus={false}
          >
            {uploadingFile ? "Subiendo…" : "Adjuntar"}
          </DrappActionLink>
          {canIssue ? (
            <DrappActionLink
              onClick={() => {
                flushEvolutionDraft();
                onOpenSheet?.("receta");
              }}
            >
              Receta
            </DrappActionLink>
          ) : null}
          {canIssue ? (
            <DrappActionLink onClick={() => onOpenSheet?.("orden")}>Orden</DrappActionLink>
          ) : null}

          <div className="ml-auto flex flex-wrap items-center gap-2 px-1">
            <span
              className={cn(
                "text-[11px]",
                autoSaveStatus === "error"
                  ? "font-medium text-[var(--destructive,#b91c1c)]"
                  : "text-[var(--muted-foreground,#64748b)]"
              )}
            >
              {autoSaveStatus === "saving"
                ? "Guardando…"
                : autoSaveStatus === "saved"
                  ? editingRecordId
                    ? "Autoguardado"
                    : null
                  : autoSaveStatus === "error"
                    ? "Error al guardar"
                    : null}
            </span>
            <button
              type="submit"
              disabled={formLoading || quickSaving}
              className="text-[13px] font-semibold text-[var(--primary,#0F4C5C)] hover:underline disabled:opacity-60"
            >
              {formLoading
                ? "Guardando…"
                : editingRecordId
                  ? "Guardar cambios"
                  : "Guardar"}
            </button>
            {onFinalize ? (
              <button
                type="button"
                disabled={finalizing || formLoading || quickSaving}
                onClick={() => void handleFinalizeClick()}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--primary)] hover:underline disabled:opacity-60"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {finalizing ? "Finalizando…" : "Finalizar"}
              </button>
            ) : null}
          </div>
        </div>
  );
}
