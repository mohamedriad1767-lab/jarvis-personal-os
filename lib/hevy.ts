import type { Workout, WorkoutExercise, WorkoutSet } from "./types";
import { uid, todayISO } from "./storage";

const dateLineRegex = /^(?:date|jour)\s*[:\-]\s*(.+)$/i;
const titleLineRegex = /^(?:workout|s[ée]ance|title|nom)\s*[:\-]\s*(.+)$/i;

function normalizeDate(raw: string): string | null {
  const trimmed = raw.trim();
  let m = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) {
    return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  }
  m = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return null;
}

function parseSets(raw: string): WorkoutSet[] {
  const sets: WorkoutSet[] = [];
  const parts = raw
    .split(/[,;]|\s+•\s+|\s+\|\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    let m = part.match(/(\d+)\s*[x×]\s*(\d+)\s*(?:@|à|a)?\s*([\d.,]+)\s*(?:kg|lb)?/i);
    if (m) {
      const setsCount = parseInt(m[1], 10);
      const reps = parseInt(m[2], 10);
      const weight = parseFloat(m[3].replace(",", "."));
      for (let i = 0; i < setsCount; i++) sets.push({ reps, weight });
      continue;
    }
    m = part.match(/(\d+)\s*reps?\s*(?:@|à|a)?\s*([\d.,]+)\s*(?:kg|lb)?/i);
    if (m) {
      sets.push({ reps: parseInt(m[1], 10), weight: parseFloat(m[2].replace(",", ".")) });
      continue;
    }
    m = part.match(/(?:set\s*\d+\s*:?\s*)?([\d.,]+)\s*kg\s*[x×]\s*(\d+)/i);
    if (m) {
      sets.push({ reps: parseInt(m[2], 10), weight: parseFloat(m[1].replace(",", ".")) });
      continue;
    }
    m = part.match(/(\d+)\s*[x×]\s*([\d.,]+)\s*kg/i);
    if (m) {
      sets.push({ reps: parseInt(m[1], 10), weight: parseFloat(m[2].replace(",", ".")) });
      continue;
    }
  }
  return sets;
}

export function parseHevy(text: string): Workout[] {
  const lines = text.split(/\r?\n/);
  const workouts: Workout[] = [];
  let current: Workout | null = null;

  const finalize = () => {
    if (current && current.exercises.length > 0) {
      workouts.push(current);
    }
    current = null;
  };

  const ensure = () => {
    if (!current) {
      current = { id: uid(), date: todayISO(), name: "Séance", exercises: [] };
    }
    return current;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const titleMatch = line.match(titleLineRegex);
    if (titleMatch) {
      finalize();
      current = { id: uid(), date: todayISO(), name: titleMatch[1].trim(), exercises: [] };
      continue;
    }

    const dateMatch = line.match(dateLineRegex);
    if (dateMatch) {
      const iso = normalizeDate(dateMatch[1]);
      if (iso) {
        ensure();
        current!.date = iso;
      }
      continue;
    }

    const exMatch = line.match(/^([^:]{2,}):\s*(.+)$/);
    if (exMatch) {
      const name = exMatch[1].trim();
      const sets = parseSets(exMatch[2]);
      if (sets.length > 0) {
        const ex: WorkoutExercise = { name, sets };
        ensure().exercises.push(ex);
      }
    }
  }
  finalize();
  return workouts;
}

export function workoutVolume(w: Workout): number {
  return w.exercises.reduce(
    (acc, ex) => acc + ex.sets.reduce((s, set) => s + set.reps * set.weight, 0),
    0,
  );
}

export function exerciseList(workouts: Workout[]): string[] {
  const set = new Set<string>();
  for (const w of workouts) for (const ex of w.exercises) set.add(ex.name);
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function epley1RM(weight: number, reps: number): number {
  if (reps <= 0) return 0;
  return weight * (1 + reps / 30);
}
