import Link from "next/link";

import { buildPatientWorkspaceUrl } from "@/features/pacientes/utils/patient-workspace-actions";
import {
  clinicDateIso,
  STUDY_CLOSE_REASONS,
  type StudyCloseReason,
  type StudyFollowupItem,
} from "@/features/recetas/utils/study-followup";

import { Badge } from "@/components/ui/badge";

function formatDay(value: string): string {
  const iso = value.length === 10 ? value : clinicDateIso(new Date(value));
  return iso.split("-").reverse().join("/");
}

function StudyStatusBadge({ item }: { item: StudyFollowupItem }) {
  if (item.status === "received") return <Badge variant="info">Para revisar</Badge>;
  if (item.status === "reviewed") return <Badge variant="success">Revisado</Badge>;
  if (item.status === "closed") return <Badge>Cerrado</Badge>;
  if (item.overdue) return <Badge variant="danger">Vencido</Badge>;
  return <Badge variant="warning">Sin hacer</Badge>;
}

export function StudyFollowupSummary({ item }: { item: StudyFollowupItem }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={buildPatientWorkspaceUrl(item.patientId, { tab: "estudios" })}
          className="font-semibold hover:underline"
        >
          {item.patientName}
        </Link>
        <StudyStatusBadge item={item} />
      </div>
      <p className="whitespace-pre-wrap break-words">{item.orderText}</p>
      <p className="text-[var(--muted-foreground)]">
        Pedido el {formatDay(item.issuedAt)}
        {item.professionalName ? ` por ${item.professionalName}` : ""}
        {item.status === "pending" ? ` · Vence el ${formatDay(item.dueDate)}` : ""}
        {item.receivedAt ? ` · Llegó el ${formatDay(item.receivedAt)}` : ""}
        {item.status === "closed" && item.closeReason
          ? ` · ${STUDY_CLOSE_REASONS[item.closeReason as StudyCloseReason] ?? ""}`
          : ""}
      </p>
      {item.lastReminderAt ? (
        <p className="text-[var(--muted-foreground)]">
          {item.reminderCount === 1 ? "1 aviso" : `${item.reminderCount} avisos`} · último el{" "}
          {formatDay(item.lastReminderAt)}
        </p>
      ) : null}
      {item.controlInvitedAt ? (
        <p className="text-[var(--muted-foreground)]">
          Invitado a control el {formatDay(item.controlInvitedAt)}
        </p>
      ) : null}
    </>
  );
}
