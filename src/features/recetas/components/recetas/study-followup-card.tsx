"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { toast } from "@/core/notifications/toast";

import { buildWhatsAppUrl } from "@/shared/utils/whatsapp";

import {
  notifyStudyPatient,
  updateStudyDueDate,
  updateStudyFollowupStatus,
} from "@/features/recetas/actions/study-followup";
import { StudyFollowupEditPanel } from "@/features/recetas/components/recetas/study-followup-edit-panel";
import { StudyFollowupSummary } from "@/features/recetas/components/recetas/study-followup-summary";
import {
  buildStudyNoticeMessage,
  type StudyCloseReason,
  type StudyFollowupItem,
  type StudyFollowupStatus,
  studyNoticeKind,
} from "@/features/recetas/utils/study-followup";

import { Button, buttonSurfaceClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Props = {
  item: StudyFollowupItem;
  clinic: { name: string; phone: string | null };
};

export function StudyFollowupCard({ item, clinic }: Props) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [closing, setClosing] = useState(false);
  const noticeKind = studyNoticeKind(item.status);
  const noticeVerb = noticeKind === "control" ? "Invitar a control" : "Avisar";

  const whatsappUrl =
    noticeKind && item.phone
      ? buildWhatsAppUrl(
          item.phone,
          buildStudyNoticeMessage({
            kind: noticeKind,
            firstName: item.firstName,
            clinicName: clinic.name,
            clinicPhone: clinic.phone,
          }),
        )
      : null;

  function run(action: () => Promise<{ success: true } | { error: string }>, done: string) {
    startTransition(async () => {
      const result = await action();
      if ("error" in result) toast.error(result.error);
      else toast.success(done);
      router.refresh();
    });
  }

  function setStatus(status: StudyFollowupStatus, done: string, closeReason?: StudyCloseReason) {
    run(() => updateStudyFollowupStatus({ orderId: item.orderId, status, closeReason }), done);
  }

  return (
    <Card>
      <div className="space-y-3 text-sm">
        <StudyFollowupSummary item={item} />
        <div className="flex flex-wrap items-end gap-2">
          {item.status === "pending" ? (
            <Button
              size="sm"
              loading={busy}
              onClick={() => setStatus("received", "Pasó a la lista para revisar")}
            >
              Llegó el resultado
            </Button>
          ) : null}
          {item.status === "received" ? (
            <>
              <Button
                size="sm"
                loading={busy}
                onClick={() => setStatus("reviewed", "Estudio revisado")}
              >
                Marcar revisado
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => setStatus("pending", "Volvió a la lista sin hacer")}
              >
                Todavía no llegó
              </Button>
            </>
          ) : null}
          {item.status === "reviewed" ? (
            <>
              <Link
                href={`/turnos/nuevo?patient=${item.patientId}&professional=${item.professionalId}`}
                className={buttonSurfaceClassName("primary", "sm")}
              >
                Dar turno
              </Link>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => setStatus("received", "Volvió a la lista para revisar")}
              >
                Volver a revisar
              </Button>
            </>
          ) : null}
          {item.status === "closed" ? (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => setStatus("pending", "Volvió a la lista sin hacer")}
            >
              Reabrir
            </Button>
          ) : null}
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonSurfaceClassName("outline", "sm")}
              onClick={() =>
                run(() => notifyStudyPatient(item.orderId, "whatsapp"), "Aviso registrado")
              }
            >
              {noticeVerb} por WhatsApp
            </a>
          ) : null}
          {noticeKind && item.email ? (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => run(() => notifyStudyPatient(item.orderId, "email"), "Mail enviado")}
            >
              {noticeVerb} por mail
            </Button>
          ) : null}
          {item.status === "pending" ? (
            <Button
              size="sm"
              variant="outline"
              aria-expanded={closing}
              onClick={() => setClosing((open) => !open)}
            >
              Cambiar fecha o cerrar
            </Button>
          ) : null}
        </div>
        {noticeKind && !whatsappUrl && !item.email ? (
          <p className="text-[var(--muted-foreground)]">
            Sin teléfono ni mail cargados: completá la ficha para poder avisarle.
          </p>
        ) : null}

        {closing && item.status === "pending" ? (
          <StudyFollowupEditPanel
            item={item}
            busy={busy}
            onDueDate={(value) =>
              run(() => updateStudyDueDate(item.orderId, value), "Fecha actualizada")
            }
            onClose={(reason) => setStatus("closed", "Estudio cerrado", reason)}
          />
        ) : null}
      </div>
    </Card>
  );
}
