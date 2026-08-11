"use client";

import { CriterionCard } from "@/components/CriterionCard";
import type { CriterionResult } from "@/types/evaluation";

interface Props {
  category: string;
  criteria: CriterionResult[];
  onChangeCriterion: (id: string, update: Partial<CriterionResult>) => void;
}

export function CategorySection({ category, criteria, onChangeCriterion }: Props) {
  const maxPoints = criteria.reduce((sum, c) => sum + c.maxPoints, 0);

  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50 p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700">{category}</h3>
        <span className="text-xs text-slate-500">{maxPoints} pts available</span>
      </div>
      <div className="space-y-3">
        {criteria.map((c) => (
          <CriterionCard
            key={c.id}
            criterion={c}
            onChange={(update) => onChangeCriterion(c.id, update)}
          />
        ))}
      </div>
    </section>
  );
}
