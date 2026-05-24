"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import { ProgressBar, Stat } from "@/components/Stat";
import { useLocalStorage, todayISO, uid, formatDateFR } from "@/lib/storage";
import type { AgenceGoals, Channel, Prospect, ProspectStage, Revenue } from "@/lib/types";

const STAGES: { key: ProspectStage; label: string; color: string }[] = [
  { key: "scraped", label: "Scraped", color: "border-line2" },
  { key: "contacted", label: "Contacté", color: "border-warn/40" },
  { key: "meeting", label: "RDV", color: "border-bone/40" },
  { key: "signed", label: "Signé", color: "border-ok/50" },
];

const CHANNELS: { key: Channel; label: string }[] = [
  { key: "cold-call", label: "Cold call" },
  { key: "cold-email", label: "Cold email" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "reseau", label: "Réseau" },
];

const DEFAULT_GOALS: AgenceGoals = { mrrGoal: 1000, totalGoal: 5000 };

export default function AgencePage() {
  const [prospects, setProspects] = useLocalStorage<Prospect[]>("agence_pipeline", []);
  const [revenues, setRevenues] = useLocalStorage<Revenue[]>("agence_revenus", []);
  const [goals, setGoals] = useLocalStorage<AgenceGoals>("agence_goals", DEFAULT_GOALS);

  const [prospectModal, setProspectModal] = useState<{ open: boolean; editing: Prospect | null }>({
    open: false,
    editing: null,
  });
  const [revenueModal, setRevenueModal] = useState(false);
  const [goalsModal, setGoalsModal] = useState(false);

  const stats = useMemo(() => {
    const totals: Record<ProspectStage, number> = {
      scraped: 0,
      contacted: 0,
      meeting: 0,
      signed: 0,
    };
    for (const p of prospects) totals[p.stage]++;
    return totals;
  }, [prospects]);

  const mrr = useMemo(
    () => revenues.filter((r) => r.type === "recurrent").reduce((s, r) => s + r.amount, 0),
    [revenues],
  );
  const totalAllTime = useMemo(() => revenues.reduce((s, r) => s + r.amount, 0), [revenues]);

  const moveProspect = (id: string, direction: 1 | -1) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const idx = STAGES.findIndex((s) => s.key === p.stage);
        const next = Math.max(0, Math.min(STAGES.length - 1, idx + direction));
        return { ...p, stage: STAGES[next].key };
      }),
    );
  };

  const deleteProspect = (id: string) => {
    if (!confirm("Supprimer ce prospect ?")) return;
    setProspects((prev) => prev.filter((p) => p.id !== id));
  };

  const saveProspect = (p: Prospect) => {
    setProspects((prev) => {
      const exists = prev.some((x) => x.id === p.id);
      if (exists) return prev.map((x) => (x.id === p.id ? p : x));
      return [...prev, p];
    });
  };

  const addRevenue = (r: Revenue) => setRevenues((prev) => [...prev, r]);
  const deleteRevenue = (id: string) => {
    if (!confirm("Supprimer ce revenu ?")) return;
    setRevenues((prev) => prev.filter((r) => r.id !== id));
  };

  const monthlyData = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of revenues) {
      const month = r.date.slice(0, 7);
      map.set(month, (map.get(month) || 0) + r.amount);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, amount]) => ({ month, amount }));
  }, [revenues]);

  return (
    <div>
      <PageHeader
        index="03"
        title="Agence"
        subtitle="Pipeline prospects · revenus · objectifs financiers"
        right={
          <div className="flex gap-4">
            <Stat label="Prospects" value={prospects.length} />
            <Stat label="MRR" value={`${mrr}€`} tone="ok" />
            <Stat label="Total" value={`${totalAllTime}€`} />
          </div>
        }
      />

      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-bone">Pipeline</h2>
          <button onClick={() => setProspectModal({ open: true, editing: null })} className="btn btn-primary">
            + Ajouter prospect
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {STAGES.map((stage) => {
            const items = prospects
              .filter((p) => p.stage === stage.key)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            return (
              <div key={stage.key} className={`panel-tight border-t-2 ${stage.color} p-4`}>
                <div className="flex items-center justify-between mb-3">
                  <span className="section-title">{stage.label}</span>
                  <span className="metric text-bone font-bold">{stats[stage.key]}</span>
                </div>
                <div className="space-y-2 min-h-[100px]">
                  {items.map((p) => (
                    <ProspectCard
                      key={p.id}
                      prospect={p}
                      canBack={stage.key !== "scraped"}
                      canForward={stage.key !== "signed"}
                      onForward={() => moveProspect(p.id, 1)}
                      onBack={() => moveProspect(p.id, -1)}
                      onEdit={() => setProspectModal({ open: true, editing: p })}
                      onDelete={() => deleteProspect(p.id)}
                    />
                  ))}
                  {items.length === 0 && (
                    <div className="text-dim text-xs text-center py-4">—</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="panel p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-bone">Revenus</h2>
            <button onClick={() => setRevenueModal(true)} className="btn">
              + Revenu
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-5">
            <Stat label="MRR actuel" value={`${mrr.toLocaleString("fr-FR")}€`} tone="ok" />
            <Stat label="Total généré" value={`${totalAllTime.toLocaleString("fr-FR")}€`} />
          </div>

          <div className="section-title mb-3">Par mois</div>
          {monthlyData.length === 0 ? (
            <div className="panel-tight p-6 text-center text-dim text-xs">
              Aucun revenu enregistré.
            </div>
          ) : (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ left: -10, right: 10, top: 5, bottom: 0 }}>
                  <CartesianGrid stroke="#242424" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "#6E6E68", fontSize: 11 }}
                    stroke="#242424"
                  />
                  <YAxis tick={{ fill: "#6E6E68", fontSize: 11 }} stroke="#242424" />
                  <Tooltip
                    cursor={{ fill: "rgba(245,245,240,0.04)" }}
                    contentStyle={{
                      background: "#161616",
                      border: "1px solid #2E2E2E",
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                    formatter={(v: number) => [`${v.toLocaleString("fr-FR")}€`, "Revenu"]}
                  />
                  <Bar dataKey="amount" fill="#4ADE80" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {revenues.length > 0 && (
            <div className="mt-4 pt-4 border-t border-line">
              <div className="section-title mb-2">Détail</div>
              <div className="max-h-40 overflow-y-auto space-y-1">
                {[...revenues]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between text-xs panel-tight px-3 py-2"
                    >
                      <div>
                        <span className="text-bone">{r.client}</span>
                        <span className="ml-2 text-[10px] font-mono text-dim uppercase">
                          {r.type === "recurrent" ? "récurrent" : "one-shot"}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-muted">{formatDateFR(r.date)}</span>
                        <span className="metric text-ok font-bold">{r.amount}€</span>
                        <button
                          onClick={() => deleteRevenue(r.id)}
                          className="text-dim hover:text-bad"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        <div className="panel p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-bone">Objectifs financiers</h2>
            <button onClick={() => setGoalsModal(true)} className="btn">
              ⚙
            </button>
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex justify-between items-baseline mb-2">
                <span className="section-title">Objectif MRR</span>
                <span className="font-mono text-xs text-muted">
                  {mrr.toLocaleString("fr-FR")}€ / {goals.mrrGoal.toLocaleString("fr-FR")}€
                </span>
              </div>
              <ProgressBar value={mrr} max={goals.mrrGoal} tone="auto" />
              <div className="text-right font-mono text-[11px] text-dim mt-1">
                {goals.mrrGoal > 0 ? Math.round((mrr / goals.mrrGoal) * 100) : 0}%
              </div>
            </div>

            <div>
              <div className="flex justify-between items-baseline mb-2">
                <span className="section-title">Objectif total all-time</span>
                <span className="font-mono text-xs text-muted">
                  {totalAllTime.toLocaleString("fr-FR")}€ /{" "}
                  {goals.totalGoal.toLocaleString("fr-FR")}€
                </span>
              </div>
              <ProgressBar value={totalAllTime} max={goals.totalGoal} tone="auto" />
              <div className="text-right font-mono text-[11px] text-dim mt-1">
                {goals.totalGoal > 0 ? Math.round((totalAllTime / goals.totalGoal) * 100) : 0}%
              </div>
            </div>

            <div className="pt-4 border-t border-line space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted">Reste à faire MRR</span>
                <span className="metric text-bone">
                  {Math.max(0, goals.mrrGoal - mrr).toLocaleString("fr-FR")}€
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted">Reste à faire total</span>
                <span className="metric text-bone">
                  {Math.max(0, goals.totalGoal - totalAllTime).toLocaleString("fr-FR")}€
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ProspectModal
        open={prospectModal.open}
        editing={prospectModal.editing}
        onClose={() => setProspectModal({ open: false, editing: null })}
        onSave={saveProspect}
      />
      <RevenueModal
        open={revenueModal}
        onClose={() => setRevenueModal(false)}
        onSave={addRevenue}
      />
      <GoalsModal
        open={goalsModal}
        onClose={() => setGoalsModal(false)}
        goals={goals}
        onSave={setGoals}
      />
    </div>
  );
}

function ProspectCard({
  prospect,
  canBack,
  canForward,
  onBack,
  onForward,
  onEdit,
  onDelete,
}: {
  prospect: Prospect;
  canBack: boolean;
  canForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const channelLabel = CHANNELS.find((c) => c.key === prospect.channel)?.label || prospect.channel;
  return (
    <div className="panel p-3 hover:border-line2 transition-colors">
      <div className="flex items-start justify-between gap-2 mb-1">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-bone truncate">{prospect.company}</div>
          <div className="text-xs text-muted truncate">{prospect.contact}</div>
        </div>
      </div>
      <div className="flex items-center gap-2 mt-2">
        <span className="text-[10px] font-mono text-dim uppercase">{channelLabel}</span>
        <span className="text-[10px] font-mono text-dim">·</span>
        <span className="text-[10px] font-mono text-dim">{formatDateFR(prospect.createdAt)}</span>
      </div>
      {prospect.notes && (
        <div className="text-[11px] text-muted mt-2 line-clamp-2">{prospect.notes}</div>
      )}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-line">
        <div className="flex gap-1">
          {canBack && (
            <button onClick={onBack} className="text-dim hover:text-bone text-xs px-1.5">
              ←
            </button>
          )}
          {canForward && (
            <button onClick={onForward} className="text-dim hover:text-ok text-xs px-1.5">
              →
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={onEdit} className="text-dim hover:text-bone text-[10px]">
            edit
          </button>
          <button onClick={onDelete} className="text-dim hover:text-bad text-[10px]">
            del
          </button>
        </div>
      </div>
    </div>
  );
}

function ProspectModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Prospect | null;
  onClose: () => void;
  onSave: (p: Prospect) => void;
}) {
  const [form, setForm] = useState<Prospect>(() =>
    editing || {
      id: uid(),
      company: "",
      contact: "",
      channel: "cold-call",
      notes: "",
      stage: "scraped",
      createdAt: todayISO(),
    },
  );

  useEffect(() => {
    if (open) {
      setForm(
        editing || {
          id: uid(),
          company: "",
          contact: "",
          channel: "cold-call",
          notes: "",
          stage: "scraped",
          createdAt: todayISO(),
        },
      );
    }
  }, [open, editing]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Modifier prospect" : "Nouveau prospect"}
      footer={
        <>
          <button onClick={onClose} className="btn">
            Annuler
          </button>
          <button
            onClick={() => {
              if (!form.company.trim()) return;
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
        <div className="label">Entreprise *</div>
        <input
          className="input"
          value={form.company}
          onChange={(e) => setForm({ ...form, company: e.target.value })}
        />
      </div>
      <div>
        <div className="label">Contact</div>
        <input
          className="input"
          value={form.contact}
          onChange={(e) => setForm({ ...form, contact: e.target.value })}
        />
      </div>
      <div>
        <div className="label">Canal</div>
        <select
          className="select"
          value={form.channel}
          onChange={(e) => setForm({ ...form, channel: e.target.value as Channel })}
        >
          {CHANNELS.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <div className="label">Stage</div>
        <select
          className="select"
          value={form.stage}
          onChange={(e) => setForm({ ...form, stage: e.target.value as ProspectStage })}
        >
          {STAGES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <div className="label">Notes</div>
        <textarea
          className="textarea"
          style={{ minHeight: 80 }}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>
    </Modal>
  );
}

function RevenueModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (r: Revenue) => void;
}) {
  const [form, setForm] = useState<Omit<Revenue, "id">>({
    client: "",
    amount: 0,
    date: todayISO(),
    type: "one-shot",
  });

  useEffect(() => {
    if (open) {
      setForm({ client: "", amount: 0, date: todayISO(), type: "one-shot" });
    }
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nouveau revenu"
      footer={
        <>
          <button onClick={onClose} className="btn">
            Annuler
          </button>
          <button
            onClick={() => {
              if (!form.client.trim() || form.amount <= 0) return;
              onSave({ ...form, id: uid() });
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
        <div className="label">Client *</div>
        <input
          className="input"
          value={form.client}
          onChange={(e) => setForm({ ...form, client: e.target.value })}
        />
      </div>
      <div>
        <div className="label">Montant (€) *</div>
        <input
          type="number"
          step="0.01"
          min="0"
          className="input"
          value={form.amount || ""}
          onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value || "0") })}
        />
      </div>
      <div>
        <div className="label">Date</div>
        <input
          type="date"
          className="input"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
        />
      </div>
      <div>
        <div className="label">Type</div>
        <select
          className="select"
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value as Revenue["type"] })}
        >
          <option value="one-shot">One-shot</option>
          <option value="recurrent">Récurrent (compte dans le MRR)</option>
        </select>
      </div>
    </Modal>
  );
}

function GoalsModal({
  open,
  onClose,
  goals,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  goals: AgenceGoals;
  onSave: (g: AgenceGoals) => void;
}) {
  const [form, setForm] = useState(goals);
  useEffect(() => {
    if (open) setForm(goals);
  }, [open, goals]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Objectifs financiers"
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
        <div className="label">Objectif MRR (€/mois)</div>
        <input
          type="number"
          min="0"
          className="input"
          value={form.mrrGoal}
          onChange={(e) => setForm({ ...form, mrrGoal: parseFloat(e.target.value || "0") })}
        />
      </div>
      <div>
        <div className="label">Objectif total (€)</div>
        <input
          type="number"
          min="0"
          className="input"
          value={form.totalGoal}
          onChange={(e) => setForm({ ...form, totalGoal: parseFloat(e.target.value || "0") })}
        />
      </div>
    </Modal>
  );
}
