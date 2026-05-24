"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ProgressBar } from "@/components/Stat";
import { useLocalStorage, todayISO, formatDateFR, startOfWeekISO } from "@/lib/storage";
import { epley1RM, exerciseList } from "@/lib/hevy";
import type {
  AgenceGoals,
  BdState,
  Measurement,
  Prospect,
  ProspectStage,
  Revenue,
  Workout,
} from "@/lib/types";

const DEFAULT_BD: BdState = {
  config: { callsGoal: 30, meetingsGoal: 5, dealsWeeklyGoal: 1 },
  current: { date: todayISO(), calls: 0, meetings: 0, deals: 0 },
  history: [],
};

const DEFAULT_GOALS: AgenceGoals = { mrrGoal: 1000, totalGoal: 5000 };

export default function DashboardPage() {
  const [workouts] = useLocalStorage<Workout[]>("workouts", []);
  const [measurements] = useLocalStorage<Measurement[]>("measurements", []);
  const [bd] = useLocalStorage<BdState>("bd_state", DEFAULT_BD);
  const [prospects] = useLocalStorage<Prospect[]>("agence_pipeline", []);
  const [revenues] = useLocalStorage<Revenue[]>("agence_revenus", []);
  const [goals] = useLocalStorage<AgenceGoals>("agence_goals", DEFAULT_GOALS);

  const [greeting, setGreeting] = useState("");
  const [dateLabel, setDateLabel] = useState("");

  useEffect(() => {
    const d = new Date();
    const h = d.getHours();
    setGreeting(
      h < 6 ? "Bonne nuit" : h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir",
    );
    setDateLabel(
      d.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    );
  }, []);

  return (
    <div>
      <div className="mb-10">
        <div className="font-mono text-[11px] text-dim uppercase tracking-widest mb-2">
          Morning check-in
        </div>
        <h1 className="text-4xl font-bold text-bone tracking-tight">{greeting}.</h1>
        <p className="text-muted mt-1 capitalize">{dateLabel}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BodyCard workouts={workouts} measurements={measurements} />
        <PerformanceCard bd={bd} />
        <AgenceCard
          prospects={prospects}
          revenues={revenues}
          goals={goals}
        />
      </div>
    </div>
  );
}

function BodyCard({
  workouts,
  measurements,
}: {
  workouts: Workout[];
  measurements: Measurement[];
}) {
  const last = useMemo(() => {
    if (workouts.length === 0) return null;
    return [...workouts].sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [workouts]);

  const lastWeight = useMemo(() => {
    const sorted = [...measurements]
      .filter((m) => m.weight !== undefined)
      .sort((a, b) => b.date.localeCompare(a.date));
    return sorted[0];
  }, [measurements]);

  const nextPR = useMemo(() => {
    const exos = exerciseList(workouts);
    let best: { name: string; current: number; pr: number; gap: number } | null = null;
    for (const name of exos) {
      let pr = 0;
      let currentBest = 0;
      const dates: { date: string; max: number }[] = [];
      for (const w of workouts) {
        const ex = w.exercises.find((e) => e.name === name);
        if (!ex) continue;
        const maxLoad = Math.max(...ex.sets.map((s) => epley1RM(s.weight, s.reps)));
        dates.push({ date: w.date, max: maxLoad });
        if (maxLoad > pr) pr = maxLoad;
      }
      const recent = dates.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 1);
      if (recent.length === 0 || pr === 0) continue;
      currentBest = recent[0].max;
      const gap = pr - currentBest;
      if (gap >= 0 && gap < pr * 0.1) {
        if (!best || gap < best.gap) {
          best = { name, current: currentBest, pr, gap };
        }
      }
    }
    return best;
  }, [workouts]);

  return (
    <Link href="/body" className="block group">
      <div className="panel p-6 h-full hover:border-line2 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-dim uppercase tracking-widest">01</span>
            <h2 className="text-lg font-bold text-bone group-hover:text-bone">Body</h2>
          </div>
          <span className="text-dim group-hover:text-bone transition-colors">→</span>
        </div>

        <div className="space-y-5">
          <div>
            <div className="section-title mb-2">Dernière séance</div>
            {last ? (
              <div>
                <div className="text-bone font-medium">{last.name}</div>
                <div className="font-mono text-xs text-muted mt-1">
                  {formatDateFR(last.date)} · {last.exercises.length} exercices
                </div>
              </div>
            ) : (
              <div className="text-dim text-xs">Aucune séance importée</div>
            )}
          </div>

          <div>
            <div className="section-title mb-2">Poids actuel</div>
            {lastWeight ? (
              <div className="flex items-baseline gap-2">
                <span className="metric text-2xl font-bold text-bone">
                  {lastWeight.weight!.toFixed(1)}
                </span>
                <span className="text-muted text-sm">kg</span>
                <span className="font-mono text-xs text-dim ml-2">
                  {formatDateFR(lastWeight.date)}
                </span>
              </div>
            ) : (
              <div className="text-dim text-xs">Aucune pesée</div>
            )}
          </div>

          <div>
            <div className="section-title mb-2">PR en approche</div>
            {nextPR ? (
              <div>
                <div className="text-bone text-sm">{nextPR.name}</div>
                <div className="font-mono text-xs text-muted mt-1">
                  {nextPR.current.toFixed(1)} kg → {nextPR.pr.toFixed(1)} kg
                </div>
                <div className="mt-2">
                  <ProgressBar value={nextPR.current} max={nextPR.pr} tone="ok" />
                </div>
              </div>
            ) : (
              <div className="text-dim text-xs">—</div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

function PerformanceCard({ bd }: { bd: BdState }) {
  const today = todayISO();
  const current = bd.current.date === today ? bd.current : { date: today, calls: 0, meetings: 0, deals: 0 };

  const dayPct = useMemo(() => {
    const c = bd.config;
    const callsPct = c.callsGoal ? Math.min(1, current.calls / c.callsGoal) : 0;
    const meetPct = c.meetingsGoal ? Math.min(1, current.meetings / c.meetingsGoal) : 0;
    return Math.round(((callsPct + meetPct) / 2) * 100);
  }, [bd.config, current]);

  const weekTotals = useMemo(() => {
    const ws = startOfWeekISO();
    const all = [
      ...bd.history.filter((h) => h.date >= ws && h.date !== current.date),
      current,
    ];
    return all.reduce(
      (a, d) => ({
        calls: a.calls + d.calls,
        meetings: a.meetings + d.meetings,
        deals: a.deals + d.deals,
      }),
      { calls: 0, meetings: 0, deals: 0 },
    );
  }, [bd.history, current]);

  return (
    <Link href="/performance" className="block group">
      <div className="panel p-6 h-full hover:border-line2 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-dim uppercase tracking-widest">02</span>
            <h2 className="text-lg font-bold text-bone">Performance</h2>
          </div>
          <span className="text-dim group-hover:text-bone transition-colors">→</span>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-5">
          <MiniMetric label="Appels" value={current.calls} goal={bd.config.callsGoal} />
          <MiniMetric label="RDV" value={current.meetings} goal={bd.config.meetingsGoal} />
          <MiniMetric label="Deals" value={current.deals} />
        </div>

        <div>
          <div className="flex justify-between items-baseline mb-2">
            <span className="section-title">Objectif jour</span>
            <span className="font-mono text-xs text-muted">{dayPct}%</span>
          </div>
          <ProgressBar value={dayPct} max={100} tone="auto" />
        </div>

        <div className="divider" />

        <div className="section-title mb-3">Cette semaine</div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="metric text-2xl font-bold text-bone">{weekTotals.calls}</div>
            <div className="text-[10px] uppercase font-mono text-dim mt-1">Appels</div>
          </div>
          <div>
            <div className="metric text-2xl font-bold text-bone">{weekTotals.meetings}</div>
            <div className="text-[10px] uppercase font-mono text-dim mt-1">RDV</div>
          </div>
          <div>
            <div className="metric text-2xl font-bold text-ok">{weekTotals.deals}</div>
            <div className="text-[10px] uppercase font-mono text-dim mt-1">Deals</div>
          </div>
        </div>
      </div>
    </Link>
  );
}

function MiniMetric({ label, value, goal }: { label: string; value: number; goal?: number }) {
  const pct = goal ? Math.min(100, Math.round((value / goal) * 100)) : 0;
  let tone = "text-bone";
  if (goal) {
    if (pct < 50) tone = "text-bad";
    else if (pct < 80) tone = "text-warn";
    else tone = "text-ok";
  }
  return (
    <div className="panel-tight p-3 text-center">
      <div className={`metric text-2xl font-bold ${tone}`}>{value}</div>
      <div className="text-[10px] uppercase font-mono text-dim mt-1">{label}</div>
      {goal !== undefined && (
        <div className="text-[10px] font-mono text-dim">/ {goal}</div>
      )}
    </div>
  );
}

function AgenceCard({
  prospects,
  revenues,
  goals,
}: {
  prospects: Prospect[];
  revenues: Revenue[];
  goals: AgenceGoals;
}) {
  const counts: Record<ProspectStage, number> = {
    scraped: 0,
    contacted: 0,
    meeting: 0,
    signed: 0,
  };
  for (const p of prospects) counts[p.stage]++;

  const mrr = revenues.filter((r) => r.type === "recurrent").reduce((s, r) => s + r.amount, 0);
  const lastDeal = useMemo(() => {
    const signed = [...revenues].sort((a, b) => b.date.localeCompare(a.date));
    return signed[0];
  }, [revenues]);

  return (
    <Link href="/agence" className="block group">
      <div className="panel p-6 h-full hover:border-line2 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-dim uppercase tracking-widest">03</span>
            <h2 className="text-lg font-bold text-bone">Agence</h2>
          </div>
          <span className="text-dim group-hover:text-bone transition-colors">→</span>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-5">
          <PipelineBadge label="Scraped" value={counts.scraped} />
          <PipelineBadge label="Contacté" value={counts.contacted} />
          <PipelineBadge label="RDV" value={counts.meeting} />
          <PipelineBadge label="Signé" value={counts.signed} accent />
        </div>

        <div className="mb-5">
          <div className="flex justify-between items-baseline mb-2">
            <span className="section-title">MRR</span>
            <span className="font-mono text-xs text-muted">
              {mrr.toLocaleString("fr-FR")}€ / {goals.mrrGoal.toLocaleString("fr-FR")}€
            </span>
          </div>
          <ProgressBar value={mrr} max={goals.mrrGoal} tone="auto" />
        </div>

        <div>
          <div className="section-title mb-2">Dernier deal</div>
          {lastDeal ? (
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-bone text-sm">{lastDeal.client}</div>
                <div className="font-mono text-xs text-muted">{formatDateFR(lastDeal.date)}</div>
              </div>
              <div className="metric text-xl font-bold text-ok">
                {lastDeal.amount.toLocaleString("fr-FR")}€
              </div>
            </div>
          ) : (
            <div className="text-dim text-xs">Aucun deal enregistré</div>
          )}
        </div>
      </div>
    </Link>
  );
}

function PipelineBadge({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div className="panel-tight p-2 text-center">
      <div className={`metric text-xl font-bold ${accent ? "text-ok" : "text-bone"}`}>{value}</div>
      <div className="text-[10px] uppercase font-mono text-dim mt-0.5">{label}</div>
    </div>
  );
}
