"use client";

import { Trash2 } from "lucide-react";

import {
  deleteAvailabilityRule,
  setAvailabilityRuleActive,
  updateAvailabilityRule,
} from "@/features/turnos/actions/turnos-config";
import type { TurnosConfigRuleRow } from "@/features/turnos/server/load-turnos-config-page";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export type TurnosConfigRunAction = (
  id: string,
  action: () => Promise<{ error?: string; success?: boolean }>
) => Promise<boolean>;

type Props = {
  rule: TurnosConfigRuleRow;
  dayNames: string[];
  sedeOptions: Array<{ value: string; label: string }>;
  busy: boolean;
  editing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  runAction: TurnosConfigRunAction;
};

function formatTimeForInput(value: string): string {
  return value.slice(0, 5);
}

export function TurnosConfigRuleItem({
  rule,
  dayNames,
  sedeOptions,
  busy,
  editing,
  onEdit,
  onCancelEdit,
  runAction,
}: Props) {
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      {editing ? (
        <form
          className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            void (async () => {
              const ok = await runAction(rule.id, () =>
                updateAvailabilityRule(rule.id, {
                  day_of_week: Number(formData.get("day_of_week")),
                  start_time: String(formData.get("start_time")),
                  end_time: String(formData.get("end_time")),
                  slot_duration: Number(formData.get("slot_duration")),
                  location_id: String(formData.get("location_id") ?? ""),
                })
              );
              if (ok) onCancelEdit();
            })();
          }}
        >
          <Select
            name="day_of_week"
            label="Día"
            required
            defaultValue={String(rule.day_of_week)}
            options={dayNames.map((label, index) => ({ value: String(index), label }))}
          />
          <Input
            name="start_time"
            label="Desde"
            type="time"
            defaultValue={formatTimeForInput(rule.start_time)}
            required
          />
          <Input
            name="end_time"
            label="Hasta"
            type="time"
            defaultValue={formatTimeForInput(rule.end_time)}
            required
          />
          <Input
            name="slot_duration"
            label="Duración (min)"
            type="number"
            defaultValue={String(rule.slot_duration)}
            min={10}
            max={120}
            required
          />
          <Select
            name="location_id"
            label="Sede"
            defaultValue={rule.location_id ?? ""}
            options={sedeOptions}
          />
          <div className="flex flex-wrap items-end gap-2">
            <Button type="submit" size="sm" loading={busy} pendingLabel="Guardando...">
              Guardar
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onCancelEdit}>
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div>
            <p className="font-medium text-slate-900">
              {rule.professional_name} · {dayNames[rule.day_of_week]} · {rule.start_time}–
              {rule.end_time}
            </p>
            <p className="text-slate-600">
              Turnos de {rule.slot_duration} min ·{" "}
              {rule.location_name ? `Sede: ${rule.location_name} · ` : "Todas las sedes · "}
              {rule.is_active ? "Activo" : "Inactivo"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onEdit}>
              Editar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={busy}
              pendingLabel="Guardando..."
              onClick={() =>
                void runAction(rule.id, () => setAvailabilityRuleActive(rule.id, !rule.is_active))
              }
            >
              {rule.is_active ? "Desactivar" : "Activar"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              loading={busy}
              pendingLabel="Eliminando..."
              onClick={() => void runAction(rule.id, () => deleteAvailabilityRule(rule.id))}
            >
              <Trash2 className="h-4 w-4" />
              Eliminar
            </Button>
          </div>
        </>
      )}
    </li>
  );
}
