export default function PageHeader({
  index,
  title,
  subtitle,
  right,
}: {
  index: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between mb-8 pb-4 border-b border-line">
      <div>
        <div className="font-mono text-[11px] text-dim uppercase tracking-widest mb-2">
          Module {index}
        </div>
        <h1 className="text-3xl font-bold text-bone tracking-tight">{title}</h1>
        {subtitle && <p className="text-muted text-sm mt-1">{subtitle}</p>}
      </div>
      {right && <div>{right}</div>}
    </div>
  );
}
