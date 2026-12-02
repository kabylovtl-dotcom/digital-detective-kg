import type { Case, Condition, GameState } from "./types";

/** "21:40" → минуты от начала суток; время после полуночи считается как следующий день. */
export function clockToMinutes(hhmm: string, start = "21:40"): number {
  const p = (s: string) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  let v = p(hhmm) - p(start);
  if (v < 0) v += 24 * 60;
  return v;
}

export function gameMinutes(c: Case, s: GameState): number {
  return s.elapsed / c.clock.secondsPerGameMinute;
}

export function correctFlagIds(c: Case, s: GameState): string[] {
  return c.flags.filter((f) => s.marked.includes(`${f.evidenceId}#${f.hotspot}`)).map((f) => f.id);
}

export function evalCondition(c: Case, s: GameState, cond: Condition | undefined): boolean {
  if (!cond) return true;
  if ("all" in cond) return cond.all.every((x) => evalCondition(c, s, x));
  if ("any" in cond) return cond.any.some((x) => evalCondition(c, s, x));
  if ("not" in cond) return !evalCondition(c, s, cond.not);
  if ("var" in cond) {
    const v = s.vars[cond.var] ?? 0;
    if (cond.gte !== undefined && v < cond.gte) return false;
    if (cond.lte !== undefined && v > cond.lte) return false;
    return true;
  }
  if ("opened" in cond) return s.opened.includes(cond.opened);
  if ("flag" in cond) return correctFlagIds(c, s).includes(cond.flag);
  if ("decision" in cond) {
    const [n, ch] = cond.decision.split(":");
    return s.decisions.some((d) => d.nodeId === n && (ch === undefined || d.choiceId === ch));
  }
  if ("time" in cond) return gameMinutes(c, s) >= clockToMinutes(cond.time, c.clock.start);
  return false;
}
