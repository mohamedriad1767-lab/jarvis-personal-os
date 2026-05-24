"use client";

import { useMemo, useState } from "react";
import {
  Line,
  LineChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "@/components/PageHeader";
import { Stat } from "@/components/Stat";
import { useLocalStorage, todayISO, uid, formatDateFR, daysAgoISO } from "@/lib/storage";
import type { Workout, Measurement } from "@/lib/types";
import { parseHevy, workoutVolume, exerciseList, epley1RM } from "@/lib/hevy";

export default function BodyPage() {
  const [workouts, setWorkouts] = useLocalStorage<Workout[]>("workouts", []);
  const [measurements, setMeasurements] = useLocalStorage<Measurement[]>("measurements", []);

  return (
    <div>
      <PageHeader
        index="01"
        title="Body"
        subtitle="Import Hevy · progression lifts · volume · mensurations"
        right={
          <div className="flex gap-4 text-right">
            <Stat label="Séances" value={workouts.length} />
            <Stat label="Mensurations" value={measurements.length} />
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ImportSection workouts={workouts} setWorkouts={setWorkouts} />
        <MeasurementsSection measurements={measurements} setMeasurements={setMeasurements} />
        <LiftsSection workouts={workouts} />
        <VolumeSection workouts={workouts} />
      </div>
    </div>
  );
}

function ImportSection({
  workouts,
  setWorkouts,
}: {
  workouts: Workout[];
  setWorkouts: (next: Workout[] | ((p: Workout[]) => Workout[])) => void;
}) {
  const [raw, setRaw] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "err" | null; msg: string }>({
    kind: null,
    msg: "",
  });

  const onImport = () => {
    const parsed = parseHevy(raw);
    if (parsed.length === 0) {
      setStatus({ kind: "err", msg: "Aucune séance détectée. Vérifie le format." });
      return;
    }
    setWorkouts((prev) => [...prev, ...parsed]);
    setStatus({
      kind: "ok",
      msg: `${parsed.length} séance${parsed.length > 1 ? "s" : ""} importée${parsed.length > 1 ? "s" : ""} (${parsed.reduce((s, w) => s + w.exercises.length, 0)} exercices)`,
    });
    setRaw("");
  };

  const onClear = () => {
    if (!confirm("Supprimer toutes les séances importées ?")) return;
    setWorkouts([]);
    setStatus({ kind: null, msg: "" });
  };

  return (
    <section className="panel p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-bone">Import séances</h2>
        <span className="font-mono text-[10px] text-dim uppercase tracking-widest">Hevy</span>
      </div>
      <p className="text-muted text-xs mb-3">
        Colle l&apos;export texte de Hevy. Format reconnu :{" "}
        <span className="font-mono text-dim">Bench Press: 4x8 @ 80kg</span>
      </p>
      <textarea
        className="textarea"
        placeholder={`Workout: Push Day\nDate: 2024-01-15\nBench Press: 4x8 @ 80kg, 4x8 @ 82.5kg\nOHP: 3x10 @ 50kg`}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <div className="flex items-center justify-between mt-4">
        <div className="text-xs">
          {status.kind === "ok" && <span className="text-ok">✓ {status.msg}</span>}
          {status.kind === "err" && <span className="text-bad">✗ {status.msg}</span>}
        </div>
        <div className="flex gap-2">
          {workouts.length > 0 && (
            <button onClick={onClear} className="btn btn-bad">
              Reset
            </button>
          )}
          <button onClick={onImport} disabled={!raw.trim()} className="btn btn-primary">
            Importer
          </button>
        </div>
      </div>

      {workouts.length > 0 && (
        <div className="mt-5 pt-4 border-t border-line">
          <div className="section-title mb-3">Dernières séances</div>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {[...workouts]
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 5)
              .map((w) => (
                <div key={w.id} className="flex justify-between text-xs">
                  <span className="text-bone">{w.name}</span>
                  <span className="font-mono text-dim">
                    {formatDateFR(w.date)} · {w.exercises.length} ex
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}

function LiftsSection({ workouts }: { workouts: Workout[] }) {
  const exercises = useMemo(() => exerciseList(workouts), [workouts]);
  const [selected, setSelected] = useState<string>("");

  const exoToUse = selected || exercises[0] || "";

  const data = useMemo(() => {
    if (!exoToUse) return [] as { date: string; max: number; e1rm: number }[];
    const points: { date: string; max: number; e1rm: number }[] = [];
    for (const w of workouts) {
      const ex = w.exercises.find((e) => e.name === exoToUse);
      if (!ex) continue;
      let max = 0;
      let e1rm = 0;
      for (const s of ex.sets) {
        if (s.weight > max) max = s.weight;
        const est = epley1RM(s.weight, s.reps);
        if (est > e1rm) e1rm = est;
      }
      points.push({ date: w.date, max, e1rm: Math.round(e1rm * 10) / 10 });
    }
    return points.sort((a, b) => a.date.localeCompare(b.date));
  }, [workouts, exoToUse]);

  const pr = data.length > 0 ? Math.max(...data.map((d) => d.max)) : 0;
  const e1rmMax = data.length > 0 ? Math.max(...data.map((d) => d.e1rm)) : 0;

  return (
    <section className="panel p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-bone">Progression lifts</h2>
        {exercises.length > 0 && (
          <select
            className="select max-w-[180px]"
            value={exoToUse}
            onChange={(e) => setSelected(e.target.value)}
          >
            {exercises.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        )}
      </div>

      {exercises.length === 0 ? (
        <EmptyHint>Importe une séance pour voir tes progressions.</EmptyHint>
      ) : (
        <>
          <div className="flex gap-6 mb-4">
            <Stat label="PR" value={pr} unit="kg" tone="ok" />
            <Stat label="1RM estimé" value={Math.round(e1rmMax)} unit="kg" />
            <Stat label="Séances" value={data.length} />
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
                <CartesianGrid stroke="#242424" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#6E6E68", fontSize: 11 }}
                  tickFormatter={(v) => formatDateFR(v)}
                  stroke="#242424"
                />
                <YAxis tick={{ fill: "#6E6E68", fontSize: 11 }} stroke="#242424" />
                <Tooltip
                  contentStyle={{
                    background: "#161616",
                    border: "1px solid #2E2E2E",
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                  labelFormatter={(v) => formatDateFR(String(v))}
                  formatter={(value: number, name) => [`${value} kg`, name === "max" ? "Charge max" : "1RM est."]}
                />
                <Line
                  type="monotone"
                  dataKey="max"
                  stroke="#F5F5F0"
                  strokeWidth={2}
                  dot={{ fill: "#F5F5F0", r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="e1rm"
                  stroke="#4ADE80"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
}

function VolumeSection({ workouts }: { workouts: Workout[] }) {
  const exercises = useMemo(() => ["__all__", ...exerciseList(workouts)], [workouts]);
  const [scope, setScope] = useState<string>("__all__");

  const data = useMemo(() => {
    return [...workouts]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((w) => {
        let volume = 0;
        if (scope === "__all__") {
          volume = workoutVolume(w);
        } else {
          const ex = w.exercises.find((e) => e.name === scope);
          if (ex) volume = ex.sets.reduce((s, set) => s + set.reps * set.weight, 0);
        }
        return { date: w.date, volume: Math.round(volume), name: w.name };
      })
      .filter((d) => d.volume > 0);
  }, [workouts, scope]);

  return (
    <section className="panel p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-bone">Volume</h2>
        {exercises.length > 1 && (
          <select
            className="select max-w-[180px]"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
          >
            {exercises.map((name) => (
              <option key={name} value={name}>
                {name === "__all__" ? "Vue globale" : name}
              </option>
            ))}
          </select>
        )}
      </div>

      {data.length === 0 ? (
        <EmptyHint>Aucun volume à afficher pour ce filtre.</EmptyHint>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ left: -10, right: 10, top: 10, bottom: 0 }}>
              <CartesianGrid stroke="#242424" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: "#6E6E68", fontSize: 11 }}
                tickFormatter={(v) => formatDateFR(v)}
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
                labelFormatter={(v) => formatDateFR(String(v))}
                formatter={(value: number) => [`${value.toLocaleString("fr-FR")} kg`, "Volume"]}
              />
              <Bar dataKey="volume" fill="#F5F5F0" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

function MeasurementsSection({
  measurements,
  setMeasurements,
}: {
  measurements: Measurement[];
  setMeasurements: (next: Measurement[] | ((p: Measurement[]) => Measurement[])) => void;
}) {
  const [form, setForm] = useState({
    date: todayISO(),
    weight: "",
    waist: "",
    arm: "",
    chest: "",
  });

  const onSave = () => {
    const entry: Measurement = {
      id: uid(),
      date: form.date,
      weight: form.weight ? parseFloat(form.weight) : undefined,
      waist: form.waist ? parseFloat(form.waist) : undefined,
      arm: form.arm ? parseFloat(form.arm) : undefined,
      chest: form.chest ? parseFloat(form.chest) : undefined,
    };
    if (!entry.weight && !entry.waist && !entry.arm && !entry.chest) return;
    setMeasurements((prev) => [...prev, entry]);
    setForm({ date: todayISO(), weight: "", waist: "", arm: "", chest: "" });
  };

  const onDelete = (id: string) => {
    if (!confirm("Supprimer cette mesure ?")) return;
    setMeasurements((prev) => prev.filter((m) => m.id !== id));
  };

  const cutoff = daysAgoISO(90);
  const chartData = useMemo(() => {
    return [...measurements]
      .filter((m) => m.date >= cutoff && m.weight !== undefined)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((m) => ({ date: m.date, weight: m.weight! }));
  }, [measurements, cutoff]);

  const lastWeight = useMemo(() => {
    const sorted = [...measurements]
      .filter((m) => m.weight !== undefined)
      .sort((a, b) => b.date.localeCompare(a.date));
    return sorted[0]?.weight;
  }, [measurements]);

  return (
    <section className="panel p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-bone">Mensurations</h2>
        {lastWeight !== undefined && (
          <Stat label="Poids" value={lastWeight.toFixed(1)} unit="kg" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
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
          <div className="label">Poids (kg)</div>
          <input
            type="number"
            step="0.1"
            className="input"
            value={form.weight}
            onChange={(e) => setForm({ ...form, weight: e.target.value })}
          />
        </div>
        <div>
          <div className="label">Taille (cm)</div>
          <input
            type="number"
            step="0.1"
            className="input"
            value={form.waist}
            onChange={(e) => setForm({ ...form, waist: e.target.value })}
          />
        </div>
        <div>
          <div className="label">Bras (cm)</div>
          <input
            type="number"
            step="0.1"
            className="input"
            value={form.arm}
            onChange={(e) => setForm({ ...form, arm: e.target.value })}
          />
        </div>
        <div className="col-span-2">
          <div className="label">Poitrine (cm)</div>
          <input
            type="number"
            step="0.1"
            className="input"
            value={form.chest}
            onChange={(e) => setForm({ ...form, chest: e.target.value })}
          />
        </div>
      </div>

      <div className="flex justify-end mt-4">
        <button onClick={onSave} className="btn btn-primary">
          Enregistrer
        </button>
      </div>

      <div className="divider" />

      <div className="section-title mb-3">Poids — 90 derniers jours</div>
      {chartData.length === 0 ? (
        <EmptyHint>Aucune pesée sur la période.</EmptyHint>
      ) : (
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ left: -20, right: 10, top: 5, bottom: 0 }}>
              <CartesianGrid stroke="#242424" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: "#6E6E68", fontSize: 10 }}
                tickFormatter={(v) => formatDateFR(v)}
                stroke="#242424"
              />
              <YAxis
                tick={{ fill: "#6E6E68", fontSize: 10 }}
                stroke="#242424"
                domain={["dataMin - 1", "dataMax + 1"]}
              />
              <Tooltip
                contentStyle={{
                  background: "#161616",
                  border: "1px solid #2E2E2E",
                  borderRadius: 6,
                  fontSize: 12,
                }}
                labelFormatter={(v) => formatDateFR(String(v))}
                formatter={(v: number) => [`${v} kg`, "Poids"]}
              />
              <Line
                type="monotone"
                dataKey="weight"
                stroke="#4ADE80"
                strokeWidth={2}
                dot={{ fill: "#4ADE80", r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {measurements.length > 0 && (
        <div className="mt-4">
          <div className="section-title mb-2">Historique</div>
          <div className="max-h-32 overflow-y-auto space-y-1">
            {[...measurements]
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 6)
              .map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between text-xs panel-tight px-3 py-2"
                >
                  <span className="font-mono text-dim">{formatDateFR(m.date)}</span>
                  <span className="flex gap-3 text-bone">
                    {m.weight !== undefined && <span>{m.weight}kg</span>}
                    {m.waist !== undefined && <span className="text-muted">T {m.waist}</span>}
                    {m.arm !== undefined && <span className="text-muted">B {m.arm}</span>}
                    {m.chest !== undefined && <span className="text-muted">P {m.chest}</span>}
                  </span>
                  <button
                    onClick={() => onDelete(m.id)}
                    className="text-dim hover:text-bad ml-2"
                  >
                    ×
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="panel-tight p-6 text-center text-dim text-xs">{children}</div>
  );
}
