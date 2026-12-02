import pre from "./pre.json";
import post from "./post.json";
export type TestDef = typeof pre;
export const TESTS = { pre, post } as const;
/** Ответы: для каждого rate — [манипулятивность 1–7, уверенность 1–7], затем индексы выбора. */
export function score(def: TestDef, a: number[] | undefined) {
  if (!a || a.length < def.rate.length * 2) return null;
  const m = def.rate.map((r, i) => ({ manip: r.manip, v: a[i * 2], c: a[i * 2 + 1] }));
  const avg = (x: number[]) => x.reduce((s, y) => s + y, 0) / (x.length || 1);
  const discr = avg(m.filter((x) => x.manip).map((x) => x.v)) - avg(m.filter((x) => !x.manip).map((x) => x.v));
  const conf = avg(m.map((x) => x.c));
  const ch = def.choice.map((q, i) => q.safe.includes(a[def.rate.length * 2 + i]));
  return { discr, conf, safe: (ch.filter(Boolean).length / ch.length) * 100 };
}
