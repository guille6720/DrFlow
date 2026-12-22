"use client";

import { type RefObject, useCallback, useState } from "react";

import { toast } from "@/core/notifications/toast";

import { archiveClinicalRecord } from "@/features/historias/actions/clinical-records";
import { uploadPatientClinicalDocument } from "@/features/pacientes/actions/patient-attachments";

type Options = {
  patientId: string;
  editingRecordId: string | null;
  lastSavedRecordId: string | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  removeClinicalRecord: (recordId: string) => void;
  /** Vuelve el compositor a una consulta nueva (formulario + tablas de la visita). */
  startFresh: () => void;
};

/** Eliminar (archivar) una evolución y adjuntar archivos desde el compositor DrApp. */
export function useDrappRecordActions({
  patientId,
  editingRecordId,
  lastSavedRecordId,
  fileInputRef,
  removeClinicalRecord,
  startFresh,
}: Options) {
  const [archivingRecord, setArchivingRecord] = useState(false);
  const [deletingRecordId, setDeletingRecordId] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);

  const handleDeleteConsultationById = useCallback(
    async (recordId: string, options?: { startNew?: boolean }) => {
      if (!recordId || deletingRecordId) return;
      const confirmed = window.confirm(
        "¿Eliminar esta evolución?\n\nSe archivará y dejará de mostrarse en la historia clínica. Podés crear una nueva después."
      );
      if (!confirmed) return;

      setDeletingRecordId(recordId);
      if (editingRecordId === recordId) setArchivingRecord(true);
      try {
        const result = await archiveClinicalRecord(recordId);
        if (result.error) {
          toast.error(result.error);
          return;
        }
        removeClinicalRecord(recordId);
        if (options?.startNew || editingRecordId === recordId) startFresh();
        toast.success("Evolución eliminada");
      } finally {
        setDeletingRecordId(null);
        setArchivingRecord(false);
      }
    },
    [deletingRecordId, editingRecordId, removeClinicalRecord, startFresh]
  );

  const handleFileSelected = useCallback(
    async (fileList: FileList | null) => {
      const file = fileList?.[0];
      if (!file) return;
      setUploadingFile(true);
      try {
        const formData = new FormData();
        formData.set("patient_id", patientId);
        formData.set("file", file);
        formData.set("category", "estudio");
        if (lastSavedRecordId) formData.set("clinical_record_id", lastSavedRecordId);
        const result = await uploadPatientClinicalDocument(formData);
        if (result.error) {
          toast.error(result.error);
          return;
        }
        toast.success("Archivo adjunto");
      } finally {
        setUploadingFile(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [fileInputRef, lastSavedRecordId, patientId]
  );

  return {
    archivingRecord,
    deletingRecordId,
    uploadingFile,
    handleDeleteConsultationById,
    handleFileSelected,
  };
}
