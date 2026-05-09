import type { Tone, Length, Language } from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
export const HISTORY_KEY = "lpg_history";
export const MAX_HISTORY = 5;

export const TONE_OPTIONS: { value: Tone; label: string }[] = [
  { value: "professionnel",   label: "Professionnel" },
  { value: "inspirant",       label: "Inspirant" },
  { value: "conversationnel", label: "Conversationnel" },
  { value: "expert",          label: "Expert" },
];

export const LENGTH_OPTIONS: { value: Length; label: string; hint: string }[] = [
  { value: "court",    label: "Court",    hint: "~500 car." },
  { value: "standard", label: "Standard", hint: "~900 car." },
  { value: "complet",  label: "Complet",  hint: "~1 300 car." },
];

export const LANGUAGE_OPTIONS: { value: Language; label: string; flag: string }[] = [
  { value: "fr", label: "Français", flag: "🇫🇷" },
  { value: "en", label: "English",  flag: "🇬🇧" },
];

export const TONE_STYLE: Record<Tone, { label: string; badge: string }> = {
  professionnel:   { label: "Professionnel",   badge: "bg-blue-100 text-blue-700" },
  inspirant:       { label: "Inspirant",       badge: "bg-purple-100 text-purple-700" },
  conversationnel: { label: "Conversationnel", badge: "bg-emerald-100 text-emerald-700" },
  expert:          { label: "Expert",          badge: "bg-orange-100 text-orange-700" },
};
