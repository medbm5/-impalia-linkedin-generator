"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

import { fmtMs, fmtN, fmtPct, fmtCost, fmtUptime } from "@/lib/formatters";
import KpiCard from "@/components/stats/KpiCard";
import Tile from "@/components/stats/Tile";
import MetricRow from "@/components/stats/MetricRow";
import CostRow from "@/components/stats/CostRow";
import SectionTitle from "@/components/stats/SectionTitle";
import BreakdownBars from "@/components/stats/BreakdownBars";
import SkeletonCard from "@/components/stats/SkeletonCard";
import Tooltip from "@/components/ui/Tooltip";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const REFRESH_MS = 10_000;

interface StatsData {
  server: { started_at: string; uptime_seconds: number; model: string };
  requests: {
    total: number; llm_calls: number; cache_hits: number;
    errors: number; cache_hit_rate: number; error_rate: number;
  };
  latency_ms: {
    avg_total: number; avg_llm_only: number;
    p95_total: number | null; p95_llm_only: number | null;
  };
  tokens: {
    prompt_total: number; completion_total: number; grand_total: number;
    avg_prompt_per_call: number; avg_completion_per_call: number; avg_total_per_call: number;
  };
  cost_usd: {
    input: number; output: number; total: number;
    avg_per_generation: number; pricing_note: string;
  };
  breakdown: { by_tone: Record<string, number>; by_length: Record<string, number>; by_language: Record<string, number> };
  cache: { live_entries: number; ttl_seconds: number; algorithm: string; key_fields: string[] };
}

const TONE_META: Record<string, { label: string; bar: string }> = {
  professionnel:   { label: "Professionnel",   bar: "bg-blue-400" },
  inspirant:       { label: "Inspirant",       bar: "bg-purple-400" },
  conversationnel: { label: "Conversationnel", bar: "bg-emerald-400" },
  expert:          { label: "Expert",          bar: "bg-orange-400" },
};
const LENGTH_META: Record<string, { label: string; bar: string }> = {
  court:    { label: "Court (~500 car.)",     bar: "bg-sky-400" },
  standard: { label: "Standard (~900 car.)",  bar: "bg-blue-500" },
  complet:  { label: "Complet (~1 300 car.)", bar: "bg-indigo-500" },
};
const LANGUAGE_META: Record<string, { label: string; bar: string }> = {
  fr: { label: "🇫🇷 Français", bar: "bg-blue-400" },
  en: { label: "🇬🇧 English",  bar: "bg-rose-400" },
};

export default function StatsPage() {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetch, setLastFetch] = useState<number>(0);
  const [secondsSince, setSecondsSince] = useState(0);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/stats`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
      setLastFetch(Date.now());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    const id = setInterval(fetchStats, REFRESH_MS);
    return () => clearInterval(id);
  }, [fetchStats]);

  useEffect(() => {
    if (!lastFetch) return;
    const id = setInterval(() => setSecondsSince(Math.floor((Date.now() - lastFetch) / 1000)), 1000);
    return () => clearInterval(id);
  }, [lastFetch]);

  const empty = data?.requests.total === 0;

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">

        {/* Top bar */}
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-white hover:shadow-sm hover:text-slate-800"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Retour
          </Link>

          <div className="text-center">
            <h1 className="text-lg font-bold text-slate-900">Statistiques d&apos;utilisation</h1>
            {data && (
              <p className="text-xs text-slate-400">
                Modèle&nbsp;<span className="font-medium text-slate-600">{data.server.model}</span>
                &nbsp;·&nbsp;démarré à&nbsp;
                {new Date(data.server.started_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
              </p>
            )}
          </div>

          <button
            onClick={fetchStats}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-white hover:shadow-sm hover:text-slate-700"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {lastFetch ? `il y a ${secondsSince}s` : "Actualiser"}
          </button>
        </div>

        {/* Loading */}
        {loading && !data && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <p className="font-semibold">Impossible de joindre le backend</p>
            <p className="mt-0.5 text-red-500">{error}</p>
            <p className="mt-1 text-xs text-red-400">Vérifiez que le serveur FastAPI tourne sur {API_URL}</p>
          </div>
        )}

        {/* Empty state */}
        {data && empty && (
          <div className="rounded-2xl bg-white p-14 text-center shadow-sm ring-1 ring-slate-100">
            <svg className="mx-auto mb-4 h-12 w-12 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
            <p className="font-medium text-slate-600">Aucune génération pour l&apos;instant</p>
            <p className="mt-1 text-sm text-slate-400">Les statistiques apparaîtront ici après les premières utilisations.</p>
            <Link href="/" className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
              Créer un premier post →
            </Link>
          </div>
        )}

        {/* Dashboard */}
        {data && !empty && (
          <div className="space-y-6">

            {/* KPI row */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <KpiCard label="Générations" value={fmtN(data.requests.total)} sub={`dont ${fmtN(data.requests.llm_calls)} appels LLM`} accent
                tooltip="Nombre total de requêtes reçues depuis le démarrage du serveur, incluant les hits de cache et les erreurs."
                icon={<svg className="h-4 w-4 text-blue-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}
              />
              <KpiCard label="Taux de cache" value={fmtPct(data.requests.cache_hit_rate)} sub={`${fmtN(data.requests.cache_hits)} réponses en cache`}
                tooltip="Part des requêtes servies depuis le cache sans appel OpenAI. Un taux élevé réduit les coûts et la latence."
                icon={<svg className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>}
              />
              <KpiCard label="Erreurs" value={fmtPct(data.requests.error_rate)} sub={`${fmtN(data.requests.errors)} erreur${data.requests.errors > 1 ? "s" : ""}`}
                tooltip="Part des requêtes ayant échoué (erreur API, timeout, JSON invalide…). Idéalement proche de 0 %."
                icon={<svg className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>}
              />
              <KpiCard label="Uptime" value={fmtUptime(data.server.uptime_seconds)} sub="depuis le démarrage"
                tooltip="Durée d'exécution continue du serveur depuis son dernier démarrage. Réinitialisé à chaque redémarrage."
                icon={<svg className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
              />
            </div>

            {/* Latency */}
            <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
              <SectionTitle title="Latence" icon={<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Tile label="Moy. totale"   value={fmtMs(data.latency_ms.avg_total)}    tooltip="Latence moyenne de bout en bout : de la réception de la requête HTTP à l'envoi de la réponse, cache inclus." />
                <Tile label="Moy. LLM seul" value={fmtMs(data.latency_ms.avg_llm_only)} tooltip="Temps moyen passé uniquement dans l'appel à l'API OpenAI. Exclut le cache et le traitement interne." />
                <Tile label="P95 total"     value={data.latency_ms.p95_total != null ? fmtMs(data.latency_ms.p95_total) : "—"} dim={data.latency_ms.p95_total == null}   tooltip="Percentile 95 de la latence totale : 95 % des requêtes ont été traitées en moins de ce temps. Plus révélateur que la moyenne pour détecter les lenteurs." />
                <Tile label="P95 LLM seul"  value={data.latency_ms.p95_llm_only != null ? fmtMs(data.latency_ms.p95_llm_only) : "—"} dim={data.latency_ms.p95_llm_only == null} tooltip="Percentile 95 de la latence OpenAI : 95 % des appels au modèle ont répondu en moins de ce délai. Calculé sur les 500 derniers appels." />
              </div>
            </div>

            {/* Tokens + Cost */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
                <SectionTitle title="Tokens consommés" icon={<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" /></svg>} />
                <div className="space-y-2.5">
                  <MetricRow label="Prompt (input)"     value={fmtN(data.tokens.prompt_total)}     sub={`moy. ${fmtN(data.tokens.avg_prompt_per_call)} / appel`}     tooltip="Tokens envoyés à OpenAI dans le prompt (système + utilisateur). Tarif GPT-4o : $2.50 / 1M tokens." />
                  <MetricRow label="Completion (output)" value={fmtN(data.tokens.completion_total)} sub={`moy. ${fmtN(data.tokens.avg_completion_per_call)} / appel`} tooltip="Tokens générés par le modèle en réponse. Ils coûtent 4× plus cher que les tokens d'entrée : $10.00 / 1M." />
                  <MetricRow label="Total"               value={fmtN(data.tokens.grand_total)}       sub={`moy. ${fmtN(data.tokens.avg_total_per_call)} / appel`}       tooltip="Somme de tous les tokens d'entrée et de sortie consommés depuis le démarrage du serveur." />
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50 p-6 shadow-sm ring-1 ring-amber-100">
                <SectionTitle title="Coût estimé (GPT-4o)" icon={<svg className="h-4 w-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
                <p className="mb-4 text-4xl font-bold tabular-nums text-amber-700">{fmtCost(data.cost_usd.total)}</p>
                <div className="space-y-2">
                  <CostRow label="Input (prompt)"      value={fmtCost(data.cost_usd.input)}              tooltip="Coût cumulé des tokens de prompt envoyés à OpenAI au tarif de $2.50 / 1M tokens." />
                  <CostRow label="Output (completion)"  value={fmtCost(data.cost_usd.output)}             tooltip="Coût cumulé des tokens générés par le modèle au tarif de $10.00 / 1M tokens." />
                  <CostRow label="Moy. par génération"  value={fmtCost(data.cost_usd.avg_per_generation)} tooltip="Coût moyen par appel LLM réel. Les hits de cache sont exclus car ils ne consomment aucun token." />
                </div>
                <p className="mt-4 text-xs text-amber-500">{data.cost_usd.pricing_note}</p>
              </div>
            </div>

            {/* Breakdown */}
            <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
              <SectionTitle title="Répartition des usages" icon={<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>} />
              <div className="grid gap-8 sm:grid-cols-3">
                <BreakdownBars title="Par ton"      data={data.breakdown.by_tone}     meta={TONE_META}     total={data.requests.total} />
                <BreakdownBars title="Par longueur" data={data.breakdown.by_length}   meta={LENGTH_META}   total={data.requests.total} />
                <BreakdownBars title="Par langue"   data={data.breakdown.by_language} meta={LANGUAGE_META} total={data.requests.total} />
              </div>
            </div>

            {/* Cache */}
            <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
              <SectionTitle title="Cache serveur" icon={<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>} />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Tile label="Entrées actives" value={fmtN(data.cache.live_entries)}  tooltip="Nombre d'entrées valides en mémoire. Les entrées expirées sont purgées automatiquement à la prochaine lecture." />
                <Tile label="TTL"             value={fmtUptime(data.cache.ttl_seconds)} tooltip="Time To Live — durée de vie d'une entrée cache. Passé ce délai, le contenu est régénéré par un appel LLM." />
                <Tile label="Algorithme"      value={data.cache.algorithm}           tooltip="Algorithme de hachage utilisé pour identifier chaque combinaison de paramètres. SHA-256 garantit l'absence de collisions pratiques." />
                <div className="rounded-xl bg-slate-50 px-4 py-3.5 ring-1 ring-slate-100">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-medium text-slate-400">Clé de hachage</p>
                    <Tooltip text="Champs combinés pour identifier une requête de manière unique. Deux requêtes identiques sur ces champs renvoient la même réponse mise en cache." />
                  </div>
                  <p className="mt-1 font-mono text-xs leading-relaxed text-slate-600">
                    {data.cache.key_fields.join(" + ")}
                  </p>
                </div>
              </div>
            </div>

            <p className="pb-4 text-center text-xs text-slate-400">
              Données en mémoire vive — réinitialisées au redémarrage du serveur.
              Actualisation automatique toutes les {REFRESH_MS / 1000}s.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
