export type Tone = "professionnel" | "inspirant" | "conversationnel" | "expert";
export type Length = "court" | "standard" | "complet";
export type Language = "fr" | "en";

export interface GenerateResult {
  linkedin_post: string;
  intention_note: string;
  cached: boolean;
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  tone: Tone;
  length?: Length;
  language?: Language;
  description: string;
  brief: string;
  linkedin_post: string;
  intention_note: string;
  cached: boolean;
}
