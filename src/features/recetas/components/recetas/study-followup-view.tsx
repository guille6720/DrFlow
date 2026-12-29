import { ClipboardCheck } from "lucide-react";
import Link from "next/link";

import { StudyFollowupCard } from "@/features/recetas/components/recetas/study-followup-card";
import {
  STUDY_FOLLOWUP_WINDOW_DAYS,
  type StudyFollowupItem,
  type StudyFollowupTab,
} from "@/features/recetas/utils/study-followup";

import { buttonSurfaceClassName } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

const TABS: { id: StudyFollowupTab; label: string; empty: string }[] = [
  { id: "sin-hacer", label: "Sin hacer", empty: "No hay estudios pendientes." },
  { id: "para-revisar", label: "Para revisar", empty: "No hay resultados para revisar." },
  { id: "revisados", label: "Revisados", empty: "Todavía no revisaste ningún estudio." },
];

type Props = {
  tab: StudyFollowupTab;
  groups: Record<StudyFollowupTab, StudyFollowupItem[]>;
  overdue: number;
  recovered: number;
  truncated: boolean;
  clinic: { name: string; phone: string | null };
};

export function StudyFollowupView({ tab, groups, overdue, recovered, truncated, clinic }: Props) {
  const items = groups[tab];
  const active = TABS.find((t) => t.id === tab)!;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Estudios pedidos</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Seguí cada estudio hasta que lo revises y el paciente vuelva. Se muestran los pedidos en
          los últimos {STUDY_FOLLOWUP_WINDOW_DAYS} días.
        </p>
        <p className="mt-2 text-sm font-medium">
          {overdue} {overdue === 1 ? "vencido" : "vencidos"} · {recovered}{" "}
          {recovered === 1 ? "recuperado" : "recuperados"} con aviso en los últimos 30 días
        </p>
      </div>

      <nav aria-label="Estado de los estudios" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/estudios-pedidos?vista=${t.id}`}
            aria-current={t.id === tab ? "page" : undefined}
            className={buttonSurfaceClassName(t.id === tab ? "primary" : "outline", "sm")}
          >
            {t.label} ({groups[t.id].length})
          </Link>
        ))}
      </nav>

      {truncated ? (
        <p role="status" className="text-sm font-medium">
          Hay demasiados estudios para mostrarlos todos: se ven los más recientes.
        </p>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={active.empty}
          description="Los estudios aparecen acá cuando emitís una orden."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <StudyFollowupCard key={item.orderId} item={item} clinic={clinic} />
          ))}
        </div>
      )}
    </div>
  );
}
