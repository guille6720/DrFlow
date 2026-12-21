"use client";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

import { deleteScheduleBlock } from "@/features/turnos/actions/turnos-config";
import type { TurnosConfigRunAction } from "@/features/turnos/components/turnos-config-rule-item";
import type { TurnosConfigBlockRow } from "@/features/turnos/server/load-turnos-config-page";
import { BLOCK_REASON_OPTIONS } from "@/features/turnos/utils/appointment-lifecycle";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { createScheduleBlock } from "@/lib/actions/settings";

type Props = {
  blocks: TurnosConfigBlockRow[];
  professionalOptions: Array<{ value: string; label: string }>;
  busyId: string | null;
  runAction: TurnosConfigRunAction;
};

export function TurnosConfigBlocksCard({ blocks, professionalOptions, busyId, runAction }: Props) {
  return (
    <Card title="Bloqueos de agenda" className="drflow-card-light border-slate-200 bg-white">
      {blocks.length === 0 ? (
        <p className="text-sm text-slate-600">No hay bloqueos futuros.</p>
      ) : (
        <ul className="divide-y divide-slate-200 text-sm">
          {blocks.map((block) => (
            <li key={block.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-slate-900">{block.professional_name}</p>
                <p className="text-slate-600">
                  {format(parseISO(block.start_at), "d MMM yyyy HH:mm", { locale: es })} –{" "}
                  {format(parseISO(block.end_at), "HH:mm", { locale: es })}
                  {block.reason ? ` · ${block.reason}` : ""}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="danger"
                loading={busyId === block.id}
                pendingLabel="Eliminando..."
                onClick={() => void runAction(block.id, () => deleteScheduleBlock(block.id))}
              >
                Eliminar
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void runAction("new-block", async () => {
            const result = await createScheduleBlock(new FormData(e.currentTarget));
            return result;
          });
        }}
      >
        <Select name="professional_id" label="Profesional" required options={professionalOptions} />
        <Select
          name="reason"
          label="Motivo"
          defaultValue="manual"
          options={BLOCK_REASON_OPTIONS.map((option) => ({
            value: option.label,
            label: option.label,
          }))}
        />
        <Input name="start_at" label="Desde" type="datetime-local" required />
        <Input name="end_at" label="Hasta" type="datetime-local" required />
        <Button
          type="submit"
          className="sm:col-span-2"
          loading={busyId === "new-block"}
          pendingLabel="Guardando..."
        >
          Crear bloqueo
        </Button>
      </form>
    </Card>
  );
}
