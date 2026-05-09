import Tooltip from "@/components/ui/Tooltip";

interface Props {
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
  icon: React.ReactNode;
  tooltip?: string;
}

export default function KpiCard({ label, value, sub, accent = false, icon, tooltip }: Props) {
  return (
    <div className={`rounded-2xl p-5 shadow-sm ring-1 ${accent ? "bg-blue-600 ring-blue-500 text-white" : "bg-white ring-slate-100"}`}>
      <div className="mb-2 flex items-center gap-2">
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${accent ? "bg-blue-500" : "bg-slate-100"}`}>
          {icon}
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <p className={`truncate text-xs font-semibold uppercase tracking-widest ${accent ? "text-blue-200" : "text-slate-400"}`}>
            {label}
          </p>
          {tooltip && (
            <span className={accent ? "[&_svg]:text-blue-300 [&_svg]:hover:text-blue-100" : ""}>
              <Tooltip text={tooltip} />
            </span>
          )}
        </div>
      </div>
      <p className={`text-3xl font-bold tabular-nums ${accent ? "text-white" : "text-slate-900"}`}>
        {value}
      </p>
      <p className={`mt-1 text-xs ${accent ? "text-blue-200" : "text-slate-500"}`}>{sub}</p>
    </div>
  );
}
