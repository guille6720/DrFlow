"use client";

import {
  clinicDateIso,
  STUDY_CLOSE_REASONS,
  type StudyCloseReason,
  type StudyFollowupItem,
} from "@/features/recetas/utils/study-followup";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const CLOSE_OPTIONS = Object.entries(STUDY_CLOSE_REASONS).map(([value, label]) => ({
  value,
  label,
}));

type Props = {
  item: StudyFollowupItem;
  busy: boolean;
  onDueDate: (value: string) => void;
  onClose: (reason: StudyCloseReason) => void;
};

export function StudyFollowupEditPanel({ item, busy, onDueDate, onClose }: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Input
        id={`due-${item.orderId}`}
        label="Nueva fecha límite"
        type="date"
        min={clinicDateIso(new Date())}
        defaultValue={item.dueDate}
        disabled={busy}
        onBlur={(e) => {
          const value = e.target.value;
          if (!value || value === item.dueDate) return;
          onDueDate(value);
        }}
      />
      <Select
        id={`close-${item.orderId}`}
        label="Cerrar sin resultado"
        placeholder="Elegí un motivo"
        options={CLOSE_OPTIONS}
        value=""
        disabled={busy}
        onChange={(e) => {
          if (!e.target.value) return;
          onClose(e.target.value as StudyCloseReason);
        }}
      />
    </div>
  );
}
