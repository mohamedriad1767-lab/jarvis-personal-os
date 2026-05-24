"use client";

import { useMemo, useState } from "react";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import { ProgressBar } from "@/components/Stat";
import { useLocalStorage, todayISO, formatDateFR, daysAgoISO, startOfWeekISO } from "@/lib/storage";
import type { BdConfig, BdDay, BdState } from "@/lib/types";

const DEFAULT_CONFIG: BdConfig = {
  callsGoal: 30,
  meetingsGoal: 5,
  dealsWeeklyGoal: 1,
};

function emptyDay(date: string): BdDay {
  return { date, calls: 0, meetings: 0, deals: 0 };
}

const DEFAULT_STATE: BdState = {
  config: DEFAULT_CONFIG,
  current: emptyDay(todayISO()),
  history: [],
};

export default function PerformancePage() {
  const [state, setState] = useLocalStorage<BdState>("bd_state", DEFAULT_STATE);
  const [configOpen, setConfigOpen] = useState(false);

  const today = todayISO();
  const current =
    state.current.date === today ? state.current : emptyDay(today);

  const dayKey = (k: "calls" | "meetings" | "deals", delta: number) => {
    setState((prev) => {
      const base = prev.current.date === today ? prev.current : emptyDay(today);
      const next = { ...base, [k]: Math.max(0, base[k] + delta) };
      return { ...prev, current: next };
    });
  };

  const validateDay = () => {
    if (current.calls === 0 && current.meetings === 0 && current.deals === 0) {
      if (!confirm("Aucune activité aujourd'hui. Valider quand même ?")) return;
    }
    setState((prev) => {
      const day = prev.current.date === today ? prev.current : current;
      const filtered = prev.history.filter((h) => h.date !== day.date);
      return {
        ...prev,
        current: emptyDay(today),
        history: [...filtered, day].sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
  };

  const last7 = useMemo(() => {
    const cutoff = daysAgoISO(6);
    const map = new Map<string, BdDay>();
    for (const h of state.history) if (h.date >= cutoff) map.set(h.date, h);
    if (current.date >= cutoff) {
      const existing = map.get(current.date);
      if (existing) {
        map.set(current.date, {
          date: current.date,
          calls: Math.max(existing.calls, current.calls),
          meetings: Math.max(existing.meetings, current.meetings),
          deals: Math.max(existing.deals, current.deals),
        });
      } else {
        map.set(current.date, current);
      }
    }
    const days: BdDay[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = daysAgoISO(i);
      days.push(map.get(d) || emptyDay(d));
    }
    return days;
  }, [state.history, current]);

  const weeklyTotals = useMemo(() => {
    const weekStart = startOfWeekISO();
    const inWeek = [
      ...state.history.filter((h) => h.date >= weekStart && h.date !== current.date),
      current,
    ];
    return inWeek.reduce(
      (a, d) => ({
        calls: a.calls + d.calls,
        meetings: a.meetings + d.meetings,
        deals: a.deals + d.deals,
      }),
      { calls: 0, meetings: 0, deals: 0 },
    );
  }, [state.history, current]);

  return (
    <div>
      <PageHeader
        index="02"
        title="Performance"
        subtitle="Business Development · activité quotidienne et hebdomadaire"
        right={
          <button onClick={() => setConfigOpen(true)} className="btn">
            ⚙ Objectifs
          </button>
        }
      />

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Counter
          label="Appels passés"
          value={current.calls}
          goal={state.config.callsGoal}
          onInc={() => dayKey("calls", 1)}
          onDec={() => dayKey("calls", -1)}
        />
        <Counter
          label="RDV pris"
          value={current.meetings}
          goal={state.config.meetingsGoal}
          onInc={() => dayKey("meetings", 1)}
          onDec={() => dayKey("meetings", -1)}
        />
        <Counter
          label="Deals signés"
          value={current.deals}
          goal={state.config.dealsWeeklyGoal}
          goalLabel="/ sem"
          weekValue={weeklyTotals.deals}
          onInc={() => dayKey("deals", 1)}
          onDec={() => dayKey("deals", -1)}
        />
      </section>

      <div className="flex justify-end mb-8">
        <button onClick={validateDay} className="btn btn-primary">
          Valider la journée
        </button>
      </div>

      <section className="panel p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-bone">Semaine en cours</h2>
          <span className="font-mono text-[10px] text-dim uppercase tracking-widest">
            Cumul vs objectif hebdo
          </span>
        </div>
        <div className="grid grid-cols-3 gap-6">
          <WeeklyCard
            label="Appels"
            value={weeklyTotals.calls}
            goal={state.config.callsGoal * 5}
          />
          <WeeklyCard
            label="RDV"
            value={weeklyTotals.meetings}
            goal={state.config.meetingsGoal * 5}
          />
          <WeeklyCard
            label="Deals"
            value={weeklyTotals.deals}
            goal={state.config.dealsWeeklyGoal}
          />
        </div>
      </section>

      <section className="panel p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-bone">7 derniers jours</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="text-left py-2 font-mono text-[11px] text-dim uppercase tracking-widest">
                  Date
                </th>
                <th className="text-right py-2 font-mono text-[11px] text-dim uppercase tracking-widest">
                  Appels
                </th>
                <th className="text-right py-2 font-mono text-[11px] text-dim uppercase tracking-widest">
                  RDV
                </th>
                <th className="text-right py-2 font-mono text-[11px] text-dim uppercase tracking-widest">
                  Deals
                </th>
              </tr>
            </thead>
            <tbody>
              {last7.map((d) => {
                const isToday = d.date === today;
                return (
                  <tr key={d.date} className="border-b border-line/50">
                    <td className="py-2.5 font-mono text-xs">
                      <span className={isToday ? "text-ok" : "text-muted"}>
                        {formatDateFR(d.date)}
                      </span>
                      {isToday && (
                        <span className="ml-2 text-[10px] text-ok uppercase">Aujourd&apos;hui</span>
                      )}
                    </td>
                    <td className="text-right metric text-bone">{d.calls}</td>
                    <td className="text-right metric text-bone">{d.meetings}</td>
                    <td className="text-right metric text-bone">{d.deals}</td>
                  </tr>
                );
              })}
              <tr className="bg-panel2">
                <td className="py-2.5 font-mono text-[11px] text-dim uppercase tracking-widest">
                  Total
                </td>
                <td className="text-right metric text-bone font-bold">
                  {last7.reduce((s, d) => s + d.calls, 0)}
                </td>
                <td className="text-right metric text-bone font-bold">
                  {last7.reduce((s, d) => s + d.meetings, 0)}
                </td>
                <td className="text-right metric text-bone font-bold">
                  {last7.reduce((s, d) => s + d.deals, 0)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <ConfigModal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        config={state.config}
        onSave={(c) => setState((prev) => ({ ...prev, config: c }))}
      />
    </div>
  );
}

function Counter({
  label,
  value,
  goal,
  goalLabel,
  weekValue,
  onInc,
  onDec,
}: {
  label: string;
  value: number;
  goal: number;
  goalLabel?: string;
  weekValue?: number;
  onInc: () => void;
  onDec: () => void;
}) {
  const trackValue = weekValue !== undefined ? weekValue : value;
  return (
    <div className="panel p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="section-title">{label}</span>
        <span className="font-mono text-[11px] text-dim">
          obj {goal}
          {goalLabel || ""}
        </span>
      </div>
      <div className="flex items-baseline gap-2 mb-3">
        <span className="metric text-5xl font-bold text-bone">{value}</span>
        {weekValue !== undefined && (
          <span className="font-mono text-xs text-muted">/ {weekValue} cette semaine</span>
        )}
      </div>
      <ProgressBar value={trackValue} max={goal} tone="auto" />
      <div className="flex gap-2 mt-4">
        <button onClick={onDec} className="btn btn-icon" disabled={value === 0}>
          −
        </button>
        <button onClick={onInc} className="btn btn-icon btn-primary">
          +
        </button>
        <div className="flex-1" />
        <span className="font-mono text-xs text-dim self-center">
          {goal > 0 ? Math.min(100, Math.round((trackValue / goal) * 100)) : 0}%
        </span>
      </div>
    </div>
  );
}

function WeeklyCard({ label, value, goal }: { label: string; value: number; goal: number }) {
  const pct = goal > 0 ? Math.round((value / goal) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between items-baseline mb-2">
        <span className="section-title">{label}</span>
        <span className="font-mono text-xs text-dim">
          {value} / {goal}
        </span>
      </div>
      <ProgressBar value={value} max={goal} tone="auto" />
      <div className="text-right font-mono text-[11px] text-dim mt-1">{pct}%</div>
    </div>
  );
}

function ConfigModal({
  open,
  onClose,
  config,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  config: BdConfig;
  onSave: (c: BdConfig) => void;
}) {
  const [form, setForm] = useState(config);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Configurer les objectifs"
      footer={
        <>
          <button onClick={onClose} className="btn">
            Annuler
          </button>
          <button
            onClick={() => {
              onSave(form);
              onClose();
            }}
            className="btn btn-primary"
          >
            Enregistrer
          </button>
        </>
      }
    >
      <div>
        <div className="label">Appels / jour</div>
        <input
          type="number"
          min="0"
          className="input"
          value={form.callsGoal}
          onChange={(e) => setForm({ ...form, callsGoal: parseInt(e.target.value || "0", 10) })}
        />
      </div>
      <div>
        <div className="label">RDV / jour</div>
        <input
          type="number"
          min="0"
          className="input"
          value={form.meetingsGoal}
          onChange={(e) =>
            setForm({ ...form, meetingsGoal: parseInt(e.target.value || "0", 10) })
          }
        />
      </div>
      <div>
        <div className="label">Deals / semaine</div>
        <input
          type="number"
          min="0"
          className="input"
          value={form.dealsWeeklyGoal}
          onChange={(e) =>
            setForm({ ...form, dealsWeeklyGoal: parseInt(e.target.value || "0", 10) })
          }
        />
      </div>
    </Modal>
  );
}
