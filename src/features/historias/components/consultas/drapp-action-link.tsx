"use client";

import { Plus } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/utils/cn";

export function DrappActionLink({
  active,
  onClick,
  children,
  showPlus = true,
  disabled = false,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
  showPlus?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "drapp-consulta-action inline-flex items-center gap-0.5 px-2 py-1 text-[13px] font-medium transition disabled:opacity-50",
        active
          ? "rounded bg-[var(--accent,#0F766E)] text-[var(--accent-foreground,#fff)] shadow-sm"
          : "rounded text-[var(--primary,#0F4C5C)] hover:bg-[var(--accent-soft,#ECFDF5)]"
      )}
    >
      {showPlus ? <Plus className="h-3.5 w-3.5" strokeWidth={2.25} /> : null}
      {children}
    </button>
  );
}
