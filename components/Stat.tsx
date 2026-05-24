export function Stat({
  label,
  value,
  unit,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  unit?: string;
  hint?: string;
  tone?: "neutral" | "ok" | "bad" | "warn";
}) {
  const toneColor =
    tone === "ok" ? "text-ok" : tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : "text-bone";
  return (
    <div>
      <div className="section-title mb-2">{label}</div>
      <div className="flex items-baseline gap-1.5">
        <span className={`metric text-3xl font-bold ${toneColor}`}>{value}</span>
        {unit && <span className="text-muted text-sm">{unit}</span>}
      </div>
      {hint && <div className="text-dim text-xs mt-1">{hint}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  tone,
}: {
  value: number;
  max: number;
  tone?: "auto" | "ok" | "bad" | "warn" | "neutral";
}) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  let color = "bg-bone";
  if (tone === "auto" || tone === undefined) {
    if (pct < 50) color = "bg-bad";
    else if (pct < 80) color = "bg-warn";
    else color = "bg-ok";
  } else if (tone === "ok") color = "bg-ok";
  else if (tone === "bad") color = "bg-bad";
  else if (tone === "warn") color = "bg-warn";

  return (
    <div className="w-full h-1.5 bg-line rounded-full overflow-hidden">
      <div
        className={`h-full ${color} transition-all duration-500`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
