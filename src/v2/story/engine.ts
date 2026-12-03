import type { Beat, Chapter, Cond, Eff, Story, StoryAction, StoryState } from "./types";

export type FlagDef = { id: string; evidenceId: string; hotspot: string };
export type World = { story: Story; flags: FlagDef[] };

const clamp = (v: number) => Math.max(0, Math.min(10, v));

export function initStory(): StoryState {
  return { ch: 0, pc: 0, vars: {}, opened: [], marked: [], links: [], chosen: [], msgs: [], board: [], free: [], hintLevel: 0, done: false, n: 0 };
}

export const foundFlags = (w: World, s: StoryState) => w.flags.filter((f) => s.marked.includes(`${f.evidenceId}#${f.hotspot}`)).map((f) => f.id);

export function check(w: World, s: StoryState, c: Cond | undefined): boolean {
  if (!c) return true;
  if ("all" in c) return c.all.every((x) => check(w, s, x));
  if ("any" in c) return c.any.some((x) => check(w, s, x));
  if ("not" in c) return !check(w, s, c.not);
  if ("var" in c) { const v = s.vars[c.var] ?? 0; return (c.gte === undefined || v >= c.gte) && (c.lte === undefined || v <= c.lte); }
  if ("opened" in c) return s.opened.includes(c.opened);
  if ("marked" in c) return s.marked.filter((m) => m.startsWith(c.marked + "#")).length >= c.gte;
  if ("flag" in c) return foundFlags(w, s).includes(c.flag);
  if ("linked" in c) { const k = [...c.linked].sort().join(); return s.links.some((l) => [...l].sort().join() === k); }
  if ("chose" in c) return s.chosen.includes(c.chose);
  return false;
}

function apply(s: StoryState, effs: Eff[]) {
  for (const e of effs) {
    if ("set" in e) s.vars[e.set] = clamp(e.value);
    else s.vars[e.add] = clamp((s.vars[e.add] ?? 0) + e.value);
  }
}

export const chapter = (w: World, s: StoryState): Chapter => w.story.chapters[s.ch];
export const beat = (w: World, s: StoryState): Beat | undefined => chapter(w, s)?.beats[s.pc];

function jumpTo(w: World, s: StoryState, id: string) {
  const i = chapter(w, s).beats.findIndex((b) => b.id === id);
  if (i < 0) throw new Error(`no beat ${id}`);
  s.pc = i;
}
function advance(s: StoryState) { s.pc++; s.hintLevel = 0; }

/** Проходит неблокирующие биты (msg/set/jump, выполненные задачи, неактуальные выборы). */
function settle(w: World, s: StoryState) {
  for (let guard = 0; guard < 500; guard++) {
    const b = beat(w, s);
    if (!b || s.done) return;
    switch (b.kind) {
      case "msg": { const { kind: _k, id: _i, ...m } = b; s.msgs.push({ ...m, n: ++s.n }); advance(s); break; }
      case "set": apply(s, b.effects); advance(s); break;
      case "lock": s.vars.locked = 1; s.vars.clock = clockMin(b.at); advance(s); break;
      case "jump": if (check(w, s, b.if)) jumpTo(w, s, b.goto); else advance(s); break;
      case "task": if (check(w, s, b.until)) advance(s); else return; break;
      case "choice": if (b.when && !check(w, s, b.when)) advance(s); else return; break;
      default: return; // say, call, board, scheme, final, end — ждут игрока
    }
  }
  throw new Error("story loop");
}

/** «23:41» → минуты игрового времени от 21:40 (после полуночи — дальше, а не раньше). */
export function clockMin(at: string) { const [h, m] = at.split(":").map(Number); let v = h * 60 + m - (21 * 60 + 40); if (v < -600) v += 1440; return v; }

/** Чистая функция: новое состояние истории после действия игрока. */
export function storyStep(w: World, prev: StoryState, a: StoryAction): StoryState {
  const s: StoryState = structuredClone(prev);
  settle(w, s);
  const b = beat(w, s);
  if (s.done || !b) return s;
  switch (a.type) {
    case "next":
      if (b.kind === "pov") { s.vars.pov = 1; advance(s); }
      else if (b.kind === "rewind") { s.vars.pov = 0; advance(s); }
      else if (b.kind === "line" || b.kind === "timurPhone" || b.kind === "outcall" || b.kind === "writeNurs" || b.kind === "names") advance(s);
      else if (b.kind === "say" || b.kind === "board") { if (b.kind === "board" && !s.board.includes(b.flag)) s.board.push(b.flag); advance(s); }
      else if (b.kind === "end") {
        if (s.ch + 1 < w.story.chapters.length) { s.ch++; s.pc = 0; s.hintLevel = 0; } else s.done = true;
      }
      break;
    case "timeout": if (b.kind === "wait") advance(s); break;
    case "unlock": s.vars.locked = 0; break;
    case "open": if (!s.opened.includes(a.id)) s.opened.push(a.id); break;
    case "mark": { const i = s.marked.indexOf(a.hs); if (i >= 0) s.marked.splice(i, 1); else s.marked.push(a.hs); break; }
    case "link": { const k = [a.a, a.b].sort() as [string, string]; if (k[0] !== k[1] && !s.links.some((l) => l.join() === k.join())) s.links.push(k); break; }
    case "hint": if (b.kind === "task") s.hintLevel = Math.min(3, s.hintLevel + 1); break;
    case "choose": {
      if (b.kind === "choice") {
        const o = b.options.find((x) => x.id === a.option); if (!o) break;
        s.chosen.push(`${b.cid}:${o.id}`); apply(s, o.effects);
        if (o.does) { const [verb, chat] = o.does.split(":"); s.hidden = { ...s.hidden, [chat]: verb === "leave" ? -1 : s.n }; }
        if (o.reply && b.chat) s.msgs.push({ n: ++s.n, chat: b.chat, from: "me", key: o.reply, me: true, tid: b.tid, warm: o.warm });
        if (o.goto) jumpTo(w, s, o.goto); else advance(s);
      } else if (b.kind === "call") {
        const o = b.options.find((x) => x.id === a.option); if (!o) break;
        s.chosen.push(`${b.cid}:${o.id}`); apply(s, o.effects);
        s.msgs.push({ n: ++s.n, chat: "call", from: "me", key: o.key, me: true });
        if (o.reply) s.msgs.push({ n: ++s.n, chat: "call", from: b.from, key: o.reply });
        advance(s);
      }
      break;
    }
    case "scheme": if (b.kind === "scheme") { s.vars.scheme = a.value; if (a.value >= 3) advance(s); } break;
    case "final": if (b.kind === "final") { s.finalActions = a.actions.map((x) => x.slice(0, 200)); advance(s); } break;
    case "say": s.msgs.push({ n: ++s.n, chat: a.chat, from: "me", key: a.key, me: true }); break;
    case "free": {
      const d = freeAvailable(w, s).find((x) => x.id === a.id); if (!d) break;
      s.free.push({ id: d.id, ch: s.ch }); apply(s, d.effects);
      if (d.chat && d.key) s.msgs.push({ n: ++s.n, chat: d.chat, from: "me", key: d.key, me: true });
      for (const r of d.reactions ?? []) s.msgs.push({ n: ++s.n, chat: r.chat, from: r.from, key: r.key, system: r.system });
      break;
    }
  }
  settle(w, s);
  return s;
}

/** Свободные действия, доступные сейчас: своей главы, не сделанные, с выполненным условием. */
export function freeAvailable(w: World, s: StoryState) {
  if (s.done) return [];
  const done = new Set((s.free ?? []).map((f) => f.id));
  return (w.story.free ?? []).filter((d) => d.ch.includes(s.ch) && !done.has(d.id) && (!d.requires || done.has(d.requires)));
}
/** Что игрок сделал в главе и к чему это привело — для экрана «Последствия». */
export function chapterConsequences(w: World, s: StoryState, ch: number) {
  const out: { key: string; tone: "good" | "bad" | "neutral" }[] = [];
  for (const f of (s.free ?? []).filter((x) => x.ch === ch)) { const d = w.story.free.find((x) => x.id === f.id); if (d) out.push({ key: d.conseqKey, tone: d.tone }); }
  const cids = new Set(w.story.chapters[ch].beats.flatMap((b) => (b.kind === "choice" || b.kind === "call" ? [b.cid] : [])));
  for (const c of s.chosen) if (cids.has(c.split(":")[0]) && w.story.conseq?.[c]) out.push(w.story.conseq[c]);
  return out;
}

export function score(w: World, s: StoryState) { return foundFlags(w, s).length + (s.vars.good ?? 0) * 2 - (s.free ?? []).filter((f) => w.story.free.find((d) => d.id === f.id)?.tone === "bad").length; }
export function rank(w: World, s: StoryState) {
  const sc = score(w, s);
  return [...w.story.ranks].sort((a, b) => b.minScore - a.minScore).find((r) => sc >= r.minScore) ?? w.story.ranks[0];
}
export function ending(w: World, s: StoryState) { return w.story.endings.find((e) => check(w, s, e.when)) ?? w.story.endings.at(-1)!; }

/** Перемотка: ровно те сообщения, что игрок видел в проходе «Ты — Нурс» (сообщения Тимура и свои ответы). */
export function rewindItems(w: World, s: StoryState) {
  return s.msgs.filter((m) => m.tid && m.chat === "timur").map((m) => ({ ...m, tactic: m.me ? undefined : w.story.tactics?.[m.tid!] }));
}

/** Начать с главы ch: предыдущие главы проигрываются мгновенно (первый вариант, ожидания по таймауту), чтобы в телефоне была настоящая история. */
export function fastForward(w: World, s: StoryState, ch: number): StoryState {
  for (let i = 0; i < 2000 && !s.done && s.ch < ch; i++) {
    const b = beat(w, s);
    if (s.vars.locked) s = storyStep(w, s, { type: "unlock" });
    else if (b?.kind === "wait") s = storyStep(w, s, { type: "timeout" });
    else if (b?.kind === "choice") s = storyStep(w, s, { type: "choose", option: b.ui === "note" ? (b.options.find((o) => o.effects.some((e) => "set" in e && e.value === s.vars.heard)) ?? b.options[0]).id : b.options[0].id });
    else s = storyStep(w, s, { type: "next" });
  }
  return s;
}
