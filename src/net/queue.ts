import type { GameEvent } from "../engine/types";
const KEY = "ddkg.queue";
let q: GameEvent[] = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
const save = () => sessionStorage.setItem(KEY, JSON.stringify(q.slice(-500)));
export const queue = {
  push(ev: GameEvent[]) { if (ev.length) { q.push(...ev); save(); } },
  peek(): GameEvent[] { return q.slice(0, 100); },
  ack(n: number) { q = q.slice(n); save(); },
  size: () => q.length,
};
