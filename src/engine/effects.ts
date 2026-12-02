import type { Case, Effect, GameState } from "./types";

export const clamp = (v: number) => Math.max(0, Math.min(10, v));

/** Применяет эффект. goto возвращается вызывающему (движок запускает узел). */
export function applyEffect(c: Case, s: GameState, e: Effect, gotos: string[]): void {
  if ("set" in e) s.vars[e.set] = clamp(e.value);
  else if ("add" in e) s.vars[e.add] = clamp((s.vars[e.add] ?? 0) + e.value);
  else if ("unlock" in e) { if (!s.unlocked.includes(e.unlock)) s.unlocked.push(e.unlock); }
  else if ("goto" in e) gotos.push(e.goto);
  else if ("ending" in e) s.forcedEnding = e.ending;
  else if ("notify" in e) {
    const chat = c.chats.find((ch) => ch.id === e.notify.from) ? e.notify.from : "erlan";
    s.messages.push({ seq: ++s.seq, t: s.elapsed, chat, from: e.notify.from, textKey: e.notify.textKey });
  }
}
