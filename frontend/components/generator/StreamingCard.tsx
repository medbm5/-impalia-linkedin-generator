import { charCounterClass } from "@/lib/formatters";

function renderPost(text: string) {
  return text.split("\n").map((line, i) => {
    if (line === "") return <br key={i} />;
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={i} className="block">
        {parts.map((part, j) =>
          part.startsWith("**") && part.endsWith("**")
            ? <strong key={j}>{part.slice(2, -2)}</strong>
            : part
        )}
      </span>
    );
  });
}

export default function StreamingCard({ post }: { post: string }) {
  return (
    <div className="mt-8 space-y-5">
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
          Génération en cours…
        </span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      {/* Live post */}
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LinkedInIcon />
            <h2 className="font-semibold text-slate-800">Post LinkedIn</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-600">
              <span className="animate-pulse">●</span> En cours
            </span>
          </div>
          <span className={`text-xs ${charCounterClass(post.length)}`}>
            {post.length} car.
          </span>
        </div>
        <div className="text-sm leading-relaxed text-slate-700">
          {renderPost(post)}
          <span className="ml-0.5 inline-block h-[1em] w-0.5 translate-y-[2px] animate-pulse bg-slate-400" />
        </div>
      </div>

      {/* Intention note skeleton */}
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
        <div className="mb-4 flex items-center gap-2">
          <IntentionIcon />
          <h2 className="font-semibold text-slate-800">Note d&apos;intention éditoriale</h2>
        </div>
        <div className="space-y-2">
          {[80, 65, 50].map((w, i) => (
            <div key={i} className="h-3 animate-pulse rounded bg-slate-100" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function LinkedInIcon() {
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
      <svg className="h-4 w-4 text-white" fill="currentColor" viewBox="0 0 24 24">
        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
      </svg>
    </div>
  );
}

function IntentionIcon() {
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100">
      <svg className="h-4 w-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    </div>
  );
}
