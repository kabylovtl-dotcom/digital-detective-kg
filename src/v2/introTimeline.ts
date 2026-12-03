import introJson from "../content/v2/intro.json";

export type Cue = { key: string; from: number; to: number };
export const INTRO = introJson as { silenceMs: number; durationMs: number; audio: string; fallbackLang: string; cues: Cue[] };

/** Субтитр, который должен быть на экране в момент ms (или null — пауза). */
export const cueAt = (cues: Cue[], ms: number) => cues.find((c) => ms >= c.from && ms < c.to)?.key ?? null;
/** Какие аудиофайлы пробовать по порядку: язык интерфейса, потом запасной (ky). */
export const audioCandidates = (lang: string) => [...new Set([lang, INTRO.fallbackLang])].map((l) => INTRO.audio.replace("{lang}", l));
/** Длительность вступления: по аудио, если оно есть, иначе по субтитрам — игра не зависит от файла. */
export const introDuration = (audioMs: number | null) => Math.max(INTRO.durationMs, audioMs != null && isFinite(audioMs) ? INTRO.silenceMs + audioMs : 0);

/** Ответ из «Заметок»: 1 дома, 2 школа, 3 друзья, 0 — не хочу отвечать. Только в памяти вкладки. */
const HEARD = "ddkg.heard";
export const getHeard = () => Number(sessionStorage.getItem(HEARD) ?? 0) || 0;
export const setHeard = (v: number) => sessionStorage.setItem(HEARD, String(v));
