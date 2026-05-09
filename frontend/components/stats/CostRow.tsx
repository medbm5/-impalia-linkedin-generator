import Tooltip from "@/components/ui/Tooltip";

interface Props {
  label: string;
  value: string;
  tooltip?: string;
}

export default function CostRow({ label, value, tooltip }: Props) {
  return (
    <div className="flex items-center justify-between text-sm">
      <div className="flex items-center gap-1.5">
        <span className="text-amber-700">{label}</span>
        {tooltip && (
          <span className="[&_svg]:text-amber-300 [&_svg]:hover:text-amber-500">
            <Tooltip text={tooltip} />
          </span>
        )}
      </div>
      <span className="font-semibold tabular-nums text-amber-800">{value}</span>
    </div>
  );
}
