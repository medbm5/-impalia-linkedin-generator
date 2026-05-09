import Tooltip from "@/components/ui/Tooltip";

interface Props {
  label: string;
  value: string;
  dim?: boolean;
  tooltip?: string;
}

export default function Tile({ label, value, dim, tooltip }: Props) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3.5 ring-1 ring-slate-100">
      <div className="flex items-center gap-1.5">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        {tooltip && <Tooltip text={tooltip} />}
      </div>
      <p className={`mt-1 text-xl font-semibold tabular-nums ${dim ? "text-slate-400" : "text-slate-800"}`}>
        {value}
      </p>
    </div>
  );
}
