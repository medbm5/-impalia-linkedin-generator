export default function LoadingSkeleton() {
  return (
    <div className="mt-8 space-y-5">
      <Divider label="Génération en cours…" />
      {[120, 60].map((lines, i) => (
        <div key={i} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
          <div className="mb-4 flex items-center gap-3">
            <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
          </div>
          <div className="space-y-2">
            {Array.from({ length: i === 0 ? 8 : 4 }).map((_, j) => (
              <div
                key={j}
                className="h-3 animate-pulse rounded bg-slate-100"
                style={{ width: `${lines - j * 5 > 40 ? lines - j * 5 : 40}%` }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-px flex-1 bg-slate-200" />
      <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">{label}</span>
      <div className="h-px flex-1 bg-slate-200" />
    </div>
  );
}
