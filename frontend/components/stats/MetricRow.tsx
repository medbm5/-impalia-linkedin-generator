import Tooltip from "@/components/ui/Tooltip";

interface Props {
  label: string;
  value: string;
  sub?: string;
  tooltip?: string;
}

export default function MetricRow({ label, value, sub, tooltip }: Props) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-2.5">
      <div className="flex items-center gap-1.5">
        <span className="text-sm text-slate-600">{label}</span>
        {tooltip && <Tooltip text={tooltip} />}
      </div>
      <div className="text-right">
        <span className="block text-sm font-semibold tabular-nums text-slate-800">{value}</span>
        {sub && <span className="block text-xs text-slate-400">{sub}</span>}
      </div>
    </div>
  );
}
