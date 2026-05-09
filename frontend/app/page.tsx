"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

import { API_URL, HISTORY_KEY, MAX_HISTORY, TONE_STYLE, LENGTH_OPTIONS, LANGUAGE_OPTIONS } from "@/lib/constants";
import type { Tone, Length, Language, GenerateResult, HistoryEntry } from "@/lib/types";
import type { PdfExportData } from "@/lib/exportPdf";

import GeneratorForm from "@/components/generator/GeneratorForm";
import LoadingSkeleton from "@/components/generator/LoadingSkeleton";
import StreamingCard from "@/components/generator/StreamingCard";
import ResultCards from "@/components/generator/ResultCards";
import HistoryPanel from "@/components/generator/HistoryPanel";

export default function Home() {
  const [description, setDescription] = useState("");
  const [brief, setBrief] = useState("");
  const [tone, setTone] = useState<Tone>("professionnel");
  const [length, setLength] = useState<Length>("standard");
  const [language, setLanguage] = useState<Language>("fr");
  const [loading, setLoading] = useState(false);
  const [streamingPost, setStreamingPost] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const scrollAnchor = useRef<HTMLDivElement>(null);

  // Load history from localStorage after hydration
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      if (stored) setHistory(JSON.parse(stored));
    } catch {}
  }, []);

  // Scroll to result zone whenever loading/result/error state changes
  useEffect(() => {
    if (loading || result || error) {
      scrollAnchor.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading, result, error]);

  function saveToHistory(entry: Omit<HistoryEntry, "id" | "timestamp">) {
    setHistory((prev) => {
      const next = [
        { ...entry, id: crypto.randomUUID(), timestamp: Date.now() },
        ...prev,
      ].slice(0, MAX_HISTORY);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  }

  function clearHistory() {
    setHistory([]);
    localStorage.removeItem(HISTORY_KEY);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setStreamingPost(null);

    try {
      const res = await fetch(`${API_URL}/generate/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, brief, tone, length, language }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        const detail = data?.detail;
        if (Array.isArray(detail)) {
          throw new Error(detail.map((d: { msg?: string }) => d.msg ?? "Erreur de validation").join(" · "));
        }
        throw new Error(typeof detail === "string" ? detail : `Erreur ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = JSON.parse(line.slice(6));

          if (payload.type === "post_delta") {
            setStreamingPost(payload.text);
          } else if (payload.type === "done") {
            const finalResult: GenerateResult = {
              linkedin_post: payload.linkedin_post,
              intention_note: payload.intention_note,
              cached: payload.cached,
            };
            setResult(finalResult);
            setStreamingPost(null);
            saveToHistory({ tone, length, language, description, brief, ...finalResult });
          } else if (payload.type === "error") {
            throw new Error(payload.message);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur inattendue s'est produite.");
    } finally {
      setLoading(false);
    }
  }

  // Build PDF export data only when a result is available
  const pdfData: PdfExportData | null = result
    ? {
        description,
        brief,
        toneLabel: TONE_STYLE[tone].label,
        lengthLabel: LENGTH_OPTIONS.find((o) => o.value === length)?.label ?? length,
        lengthHint: LENGTH_OPTIONS.find((o) => o.value === length)?.hint ?? "",
        languageLabel: LANGUAGE_OPTIONS.find((o) => o.value === language)?.label ?? language,
        linkedin_post: result.linkedin_post,
        intention_note: result.intention_note,
        cached: result.cached,
      }
    : null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">

        {/* Top nav */}
        <div className="mb-6 flex justify-end">
          <Link
            href="/stats"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-white hover:shadow-sm hover:text-slate-700"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
            Statistiques
          </Link>
        </div>

        {/* Header */}
        <div className="mb-10 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-1.5 text-sm font-medium text-blue-700">
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
            </svg>
            Générateur de Posts LinkedIn
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Créez des posts qui{" "}
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              engagent
            </span>
          </h1>
          <p className="mt-3 text-slate-500">
            Décrivez votre entreprise, donnez un brief, choisissez un ton — et laissez l&apos;IA rédiger pour vous.
          </p>
        </div>

        <GeneratorForm
          description={description}  setDescription={setDescription}
          brief={brief}              setBrief={setBrief}
          tone={tone}                setTone={setTone}
          length={length}            setLength={setLength}
          language={language}        setLanguage={setLanguage}
          loading={loading}
          onSubmit={handleSubmit}
        />

        {/* Invisible anchor — scroll target for all result zones */}
        <div ref={scrollAnchor} />

        {loading && !streamingPost && <LoadingSkeleton />}
        {loading && streamingPost   && <StreamingCard post={streamingPost} />}

        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <svg className="mt-0.5 h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="font-semibold">Une erreur s&apos;est produite</p>
              <p className="mt-0.5 text-red-600">{error}</p>
            </div>
          </div>
        )}

        {result && pdfData && <ResultCards result={result} pdfData={pdfData} />}

        <HistoryPanel
          history={history}
          onRestore={(entry) => {
            if (entry.description !== undefined) setDescription(entry.description);
            setBrief(entry.brief);
            setTone(entry.tone);
            if (entry.length)   setLength(entry.length);
            if (entry.language) setLanguage(entry.language);
            setResult({
              linkedin_post: entry.linkedin_post,
              intention_note: entry.intention_note,
              cached: entry.cached,
            });
          }}
          onClear={clearHistory}
        />
      </div>
    </main>
  );
}
