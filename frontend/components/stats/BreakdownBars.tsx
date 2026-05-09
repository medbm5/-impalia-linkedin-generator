import { fmtN } from "@/lib/formatters";

interface Props {
  title: string;
  data: Record<string, number>;
  meta: Record<string, { label: string; bar: string }>;
  total: number;
}

export default function BreakdownBars({ title, data, meta, total }: Props) {
  const entries = Object.entries(data).sort(([, a], [, b]) => b - a);

  return (
    <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">{title}</p>
      <div className="space-y-2.5">
        {entries.length === 0 && <p className="text-sm text-slate-400">—</p>}
        {entries.map(([key, count]) => {
          const pct = total > 0 ? (count / total) * 100 : 0;
          const m = meta[key] ?? { label: key, bar: "bg-slate-300" };
          return (
            <div key={key}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{m.label}</span>
                <span className="tabular-nums text-slate-500">{fmtN(count)} · {pct.toFixed(1)} %</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${m.bar}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
