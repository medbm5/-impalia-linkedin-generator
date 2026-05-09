export default function SkeletonCard() {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <div className="mb-2 flex items-center gap-2">
        <div className="h-7 w-7 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
      </div>
      <div className="h-8 w-24 animate-pulse rounded bg-slate-200" />
      <div className="mt-2 h-3 w-16 animate-pulse rounded bg-slate-100" />
    </div>
  );
}
