import { TONE_STYLE, LENGTH_OPTIONS, MAX_HISTORY } from "@/lib/constants";
import { relativeTime } from "@/lib/formatters";
import type { HistoryEntry } from "@/lib/types";

interface Props {
  history: HistoryEntry[];
  onRestore: (entry: HistoryEntry) => void;
  onClear: () => void;
}

export default function HistoryPanel({ history, onRestore, onClear }: Props) {
  if (history.length === 0) return null;

  return (
    <div className="mt-12 pb-8">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h2 className="text-sm font-semibold text-slate-700">Historique</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
            {history.length} / {MAX_HISTORY}
          </span>
        </div>
        <button
          onClick={onClear}
          className="text-xs text-slate-400 transition hover:text-red-500"
        >
          Tout effacer
        </button>
      </div>

      <div className="space-y-2">
        {history.map((entry) => (
          <div
            key={entry.id}
            className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-100"
          >
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE_STYLE[entry.tone].badge}`}>
              {TONE_STYLE[entry.tone].label}
            </span>
            {entry.length && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                {LENGTH_OPTIONS.find((o) => o.value === entry.length)?.hint}
              </span>
            )}
            <p className="min-w-0 flex-1 truncate text-sm text-slate-500">{entry.brief}</p>
            <span className="shrink-0 text-xs text-slate-400">{relativeTime(entry.timestamp)}</span>
            <button
              onClick={() => onRestore(entry)}
              className="shrink-0 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 transition hover:bg-blue-50 hover:text-blue-600 hover:ring-blue-200 active:scale-95"
            >
              Restaurer
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
