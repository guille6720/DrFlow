"use client";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarClock } from "lucide-react";
import { type ReactNode, useState } from "react";

import { toast } from "@/core/notifications/toast";
import type { AppointmentAgendaRow } from "@/core/supabase/query-types";

import { RescheduleAppointmentDialog } from "@/features/agenda/components/agenda/reschedule-appointment-dialog";
import { cancelAppointmentRequest } from "@/features/agenda/utils/cancel-appointment-request";
import { LABEL_CLASS, MUTED_CLASS, VALUE_CLASS } from "@/features/turnos/components/turnos-nuevo-classes";
import {
  CANCELLATION_REASON_OPTIONS,
  type CancellationCategory,
  resolveAppointmentLifecycleLabel,
} from "@/features/turnos/utils/appointment-lifecycle";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

export function getPatientName(appointment: AppointmentAgendaRow): string {
  const patient = appointment.patients as { first_name: string; last_name: string } | undefined;
  if (!patient) return "Paciente";
  return `${patient.last_name}, ${patient.first_name}`;
}

export function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className={LABEL_CLASS}>{label}</dt>
      <dd className={VALUE_CLASS}>{children}</dd>
    </div>
  );
}

export function ExistingAppointmentSummary({
  appointment,
  appointments,
  scheduleBlocks,
  defaultDuration,
  onUpdated,
}: {
  appointment: AppointmentAgendaRow;
  appointments: AppointmentAgendaRow[];
  scheduleBlocks: { start_at: string; end_at: string; reason: string | null }[];
  defaultDuration: number;
  onUpdated: () => void;
}) {
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const canModify = appointment.status === "pending" || appointment.status === "confirmed";

  return (
    <>
      <dl className="space-y-3 text-sm">
        <SummaryRow label="Paciente">{getPatientName(appointment)}</SummaryRow>
        <SummaryRow label="Horario">
          {format(parseISO(appointment.start_at), "EEE d MMM · HH:mm 'hs'", { locale: es })}
        </SummaryRow>
        <SummaryRow label="Estado">
          <Badge variant={appointment.status === "confirmed" ? "success" : "warning"}>
            {resolveAppointmentLifecycleLabel({
              status: appointment.status,
              waitingRoomStatus: appointment.waiting_room_status,
              isOverbooking: appointment.is_overbooking ?? undefined,
              rescheduledAt: appointment.rescheduled_at,
            })}
          </Badge>
        </SummaryRow>
      </dl>

      {canModify ? (
        <Button
          type="button"
          variant="outline"
          className="mt-4 w-full"
          onClick={() => setRescheduleOpen(true)}
        >
          <CalendarClock className="mr-1 h-4 w-4" />
          Reprogramar turno
        </Button>
      ) : (
        <p className={`mt-3 ${MUTED_CLASS}`}>
          Este turno ya no admite reprogramación ni cancelación desde acá.
        </p>
      )}

      <RescheduleAppointmentDialog
        appointment={appointment}
        appointments={appointments}
        scheduleBlocks={scheduleBlocks}
        defaultDuration={defaultDuration}
        open={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        onSaved={() => {
          toast.success("Turno reprogramado");
          onUpdated();
        }}
      />
    </>
  );
}

export function ExistingAppointmentCancelPanel({
  appointment,
  onCancelled,
}: {
  appointment: AppointmentAgendaRow;
  onCancelled: () => void;
}) {
  const [category, setCategory] = useState<CancellationCategory>("clinic");
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  const canCancel = appointment.status === "pending" || appointment.status === "confirmed";

  if (!canCancel) return null;

  async function handleCancel() {
    setError(null);
    setActing(true);
    try {
      const result = await cancelAppointmentRequest(appointment.id, category);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setCategory("clinic");
      onCancelled();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cancelar el turno");
    } finally {
      setActing(false);
    }
  }

  return (
    <div className="rounded-xl border border-red-200 bg-red-50/80 p-4">
      <p className="text-sm font-semibold text-red-900">Cancelación</p>
      <p className="mt-1 text-sm text-red-800/90">
        Turno de {getPatientName(appointment)} —{" "}
        {format(parseISO(appointment.start_at), "EEE d MMM · HH:mm 'hs'", { locale: es })}
      </p>
      <div className="mt-3 space-y-3">
        <Select
          label="Motivo de cancelación"
          required
          value={category}
          onChange={(e) => {
            setCategory(e.target.value as CancellationCategory);
            setError(null);
          }}
          options={CANCELLATION_REASON_OPTIONS.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
          error={error ?? undefined}
        />
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <Button
          type="button"
          variant="danger"
          className="w-full"
          loading={acting}
          onClick={() => void handleCancel()}
        >
          Confirmar cancelación
        </Button>
      </div>
    </div>
  );
}
