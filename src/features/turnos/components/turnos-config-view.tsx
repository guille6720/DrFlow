"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { toast } from "@/core/notifications/toast";

import { createTurnosAvailabilityRule } from "@/features/turnos/actions/turnos-config";
import { TurnosConfigBlocksCard } from "@/features/turnos/components/turnos-config-blocks-card";
import { TurnosConfigRuleItem } from "@/features/turnos/components/turnos-config-rule-item";
import type {
  TurnosConfigBlockRow,
  TurnosConfigRuleRow,
} from "@/features/turnos/server/load-turnos-config-page";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Props = {
  rules: TurnosConfigRuleRow[];
  blocks: TurnosConfigBlockRow[];
  professionals: Array<{ id: string; name: string }>;
  locations: Array<{ id: string; name: string }>;
  defaultDuration: number;
  dayNames: string[];
};

function locationOptions(locations: Array<{ id: string; name: string }>) {
  return [{ value: "", label: "Todas las sedes" }, ...locations.map((l) => ({ value: l.id, label: l.name }))];
}

export function TurnosConfigView({ rules, blocks, professionals, locations, defaultDuration, dayNames }: Props) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);

  async function runAction(id: string, action: () => Promise<{ error?: string; success?: boolean }>) {
    setBusyId(id);
    const result = await action();
    setBusyId(null);
    if (result.error) {
      toast.error(result.error);
      return false;
    }
    toast.success("Actualizado");
    router.refresh();
    return true;
  }

  const professionalOptions = professionals.map((p) => ({ value: p.id, label: p.name }));
  const sedeOptions = locationOptions(locations);

  return (
    <div className="drflow-card-light space-y-6 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm sm:p-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Configuración de agenda</h1>
        <p className="text-sm text-slate-600">
          Horarios semanales (valen todo el año), bloqueos y duración de turnos por profesional.
        </p>
      </div>

      <Card title="Horarios semanales" className="drflow-card-light border-slate-200 bg-white">
        {rules.length === 0 ? (
          <p className="text-sm text-slate-600">No hay horarios cargados.</p>
        ) : (
          <ul className="divide-y divide-slate-200 text-sm">
            {rules.map((rule) => (
              <TurnosConfigRuleItem
                key={rule.id}
                rule={rule}
                dayNames={dayNames}
                sedeOptions={sedeOptions}
                busy={busyId === rule.id}
                editing={editingRuleId === rule.id}
                onEdit={() => setEditingRuleId(rule.id)}
                onCancelEdit={() => setEditingRuleId(null)}
                runAction={runAction}
              />
            ))}
          </ul>
        )}

        <form
          className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            void runAction("new-rule", () => createTurnosAvailabilityRule(new FormData(e.currentTarget)));
          }}
        >
          <Select name="professional_id" label="Profesional" required options={professionalOptions} />
          <Select
            name="day_of_week"
            label="Día"
            required
            options={dayNames.map((label, index) => ({ value: String(index), label }))}
          />
          <Input name="start_time" label="Desde" type="time" defaultValue="09:00" required />
          <Input name="end_time" label="Hasta" type="time" defaultValue="18:00" required />
          <Input
            name="slot_duration"
            label="Duración (min)"
            type="number"
            defaultValue={String(defaultDuration)}
            min={10}
            max={120}
          />
          <Select name="location_id" label="Sede (opcional)" options={sedeOptions} />
          <div className="flex items-end">
            <Button type="submit" loading={busyId === "new-rule"} pendingLabel="Guardando...">
              Agregar horario
            </Button>
          </div>
        </form>
      </Card>

      <TurnosConfigBlocksCard
        blocks={blocks}
        professionalOptions={professionalOptions}
        busyId={busyId}
        runAction={runAction}
      />
    </div>
  );
}
