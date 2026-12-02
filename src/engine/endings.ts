import type { Case, GameState } from "./types";
import { evalCondition } from "./conditions";

export function pickEnding(c: Case, s: GameState): string {
  if (s.forcedEnding) return s.forcedEnding;
  const sorted = [...c.endings].sort((a, b) => b.priority - a.priority);
  const hit = sorted.find((e) => evalCondition(c, s, e.when));
  return (hit ?? sorted[sorted.length - 1]).id;
}
