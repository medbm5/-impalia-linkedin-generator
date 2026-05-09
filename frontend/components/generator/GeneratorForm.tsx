import { TONE_OPTIONS, LENGTH_OPTIONS, LANGUAGE_OPTIONS } from "@/lib/constants";
import type { Tone, Length, Language } from "@/lib/types";
import Spinner from "@/components/ui/Spinner";

interface Props {
  description: string;
  setDescription: (v: string) => void;
  brief: string;
  setBrief: (v: string) => void;
  tone: Tone;
  setTone: (v: Tone) => void;
  length: Length;
  setLength: (v: Length) => void;
  language: Language;
  setLanguage: (v: Language) => void;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export default function GeneratorForm({
  description, setDescription,
  brief, setBrief,
  tone, setTone,
  length, setLength,
  language, setLanguage,
  loading, onSubmit,
}: Props) {
  const canSubmit = description.trim().length > 0 && brief.trim().length > 0 && !loading;

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">

        {/* Description */}
        <div className="mb-5">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-700">
              Description de l&apos;entreprise
            </label>
            <span className={`text-xs font-medium ${description.length > 1900 ? "text-red-500" : "text-slate-400"}`}>
              {description.length} / 2 000
            </span>
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={5}
            placeholder="Décrivez votre entreprise, vos valeurs, votre secteur d'activité, votre mission…"
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder-slate-400 transition focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* Brief */}
        <div className="mb-5">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-700">Brief du post</label>
            <span className={`text-xs font-medium ${brief.length > 450 ? "text-red-500" : "text-slate-400"}`}>
              {brief.length} / 500
            </span>
          </div>
          <textarea
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Quel est le sujet du post ? Quel message souhaitez-vous faire passer ?"
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder-slate-400 transition focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* Tone */}
        <div className="mb-5">
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">Ton du post</label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as Tone)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 transition focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            {TONE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Length */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">Longueur du post</label>
          <div className="grid grid-cols-3 gap-2">
            {LENGTH_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLength(opt.value)}
                className={`rounded-xl border px-3 py-2.5 text-center transition ${
                  length === opt.value
                    ? "border-blue-400 bg-blue-50 ring-2 ring-blue-100"
                    : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white"
                }`}
              >
                <span className={`block text-sm font-semibold ${length === opt.value ? "text-blue-700" : "text-slate-700"}`}>
                  {opt.label}
                </span>
                <span className={`block text-xs ${length === opt.value ? "text-blue-500" : "text-slate-400"}`}>
                  {opt.hint}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Language */}
        <div className="mt-5 flex items-center justify-between">
          <label className="text-sm font-semibold text-slate-700">Langue de rédaction</label>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLanguage(opt.value)}
                className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  language === opt.value
                    ? "bg-white text-slate-800 shadow-sm ring-1 ring-slate-200"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <span>{opt.flag}</span>
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={!canSubmit}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-md transition hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <>
            <Spinner />
            Génération en cours…
          </>
        ) : (
          <>
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Générer le post
          </>
        )}
      </button>
    </form>
  );
}
