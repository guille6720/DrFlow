"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { PageMeta } from "@/core/supabase/pagination";

import { updateWaitingListStatus } from "@/features/turnos/actions/waiting-list";
import {
  WaitingListEntryCard,
  type WaitingListStatusUpdate,
} from "@/features/turnos/components/waiting-list-entry-card";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ListPagination, ListPaginationLabel } from "@/components/ui/list-pagination";

export type WaitingListRow = {
  id: string;
  status: string;
  notes: string | null;
  consultation_modality: string;
  preferred_date_from: string | null;
  preferred_date_to: string | null;
  preferred_time_from: string | null;
  preferred_time_to: string | null;
  created_at: string;
  patients: { first_name: string; last_name: string; document_number: string; phone: string | null } | null;
  professionals: { display_name: string | null; profiles: { full_name: string | null } | null } | null;
  specialties: { name: string } | null;
};

type Props = {
  entries: WaitingListRow[];
  pageMeta?: PageMeta;
  searchQuery?: string;
  buildPageHref?: (page: number) => string;
};

export function WaitingListView({
  entries,
  pageMeta,
  searchQuery = "",
  buildPageHref,
}: Props) {
  const router = useRouter();
  const [q, setQ] = useState(searchQuery);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleStatus(id: string, status: WaitingListStatusUpdate) {
    setUpdatingId(id);
    await updateWaitingListStatus(id, status);
    setUpdatingId(null);
    router.refresh();
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    const term = q.trim();
    if (term) params.set("q", term);
    const qs = params.toString();
    router.push(qs ? `/turnos/lista-espera?${qs}` : "/turnos/lista-espera");
  }

  const { page = 1, totalPages = 1, total = entries.length } = pageMeta ?? {};
  const hasPagination = Boolean(buildPageHref && pageMeta && totalPages > 1);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Lista de espera</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Pacientes esperando un turno compatible. Cuando se libera un horario, contactalos desde acá.
        </p>
      </div>

      <form onSubmit={submitSearch} className="flex flex-wrap gap-2">
        <Input
          label="Buscar paciente"
          placeholder="Nombre, apellido o DNI"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[240px] flex-1"
          type="search"
          autoComplete="off"
        />
        <Button type="submit" variant="secondary" className="self-end">
          Buscar
        </Button>
      </form>

      {pageMeta ? (
        <p className="text-sm text-[var(--muted-foreground)]">
          {total} en lista · mostrando {entries.length} fila(s) en esta página
          {searchQuery ? (
            <>
              {" "}
              · filtro: <span className="font-medium">{searchQuery}</span>
            </>
          ) : null}
        </p>
      ) : null}

      {entries.length === 0 ? (
        <Card>
          <p className="text-sm text-[var(--muted-foreground)]">
            {searchQuery ? "No hay coincidencias en la lista de espera." : "No hay pacientes en lista de espera."}
          </p>
        </Card>
      ) : (
        entries.map((entry) => (
          <WaitingListEntryCard
            key={entry.id}
            entry={entry}
            busy={updatingId === entry.id}
            onStatus={(id, status) => void handleStatus(id, status)}
          />
        ))
      )}

      {hasPagination && buildPageHref ? (
        <ListPagination>
          {page > 1 ? (
            <Link href={buildPageHref(page - 1)}>
              <Button
                variant="outline"
                size="sm"
                className="border-slate-500 bg-slate-700/80 text-slate-100 hover:bg-slate-600"
              >
                <ChevronLeft className="h-4 w-4" /> Anterior
              </Button>
            </Link>
          ) : null}
          <ListPaginationLabel
            current={page}
            totalPages={totalPages}
            suffix={`${total} en lista`}
          />
          {page < totalPages ? (
            <Link href={buildPageHref(page + 1)}>
              <Button
                variant="outline"
                size="sm"
                className="border-slate-500 bg-slate-700/80 text-slate-100 hover:bg-slate-600"
              >
                Siguiente <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : null}
        </ListPagination>
      ) : null}
    </div>
  );
}
