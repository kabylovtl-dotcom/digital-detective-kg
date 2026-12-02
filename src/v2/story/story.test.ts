import { describe, it, expect } from "vitest";
import storyJson from "../../content/v2/story.json";
import text from "../../content/v2/story.ru.json";
import caseJson from "../../content/case001/case.json";
import type { Beat, Cond, Story, StoryState } from "./types";
import { beat, chapterConsequences, ending, initStory, rank, storyStep, type World, check } from "./engine";

const W: World = { story: storyJson as unknown as Story, flags: (caseJson as any).flags };
type Policy = Record<string, string>; // cid → option

/** «Бот-игрок»: выполняет задачи так, как сделал бы ученик, и выбирает по политике. */
function solve(s: StoryState, c: Cond): StoryState {
  if ("all" in c) return c.all.reduce(solve, s);
  if ("opened" in c) return storyStep(W, s, { type: "open", id: c.opened });
  if ("marked" in c) {
    const hs = W.flags.filter((f) => f.evidenceId === c.marked).slice(0, c.gte);
    return hs.reduce((x, f) => storyStep(W, x, { type: "mark", hs: `${f.evidenceId}#${f.hotspot}` }), s);
  }
  if ("linked" in c) return storyStep(W, s, { type: "link", a: c.linked[0], b: c.linked[1] });
  throw new Error("cannot solve " + JSON.stringify(c));
}
function play(p: Policy): StoryState {
  let s = storyStep(W, initStory(), { type: "hint" });
  for (let i = 0; i < 2000 && !s.done; i++) {
    const b = beat(W, s) as Beat;
    if (b.kind === "task") { expect(s.hintLevel).toBe(0); s = storyStep(W, s, { type: "hint" }); s = solve(s, b.until); }
    else if (b.kind === "choice" || b.kind === "call") s = storyStep(W, s, { type: "choose", option: p[b.cid] ?? b.options[0].id });
    else if (b.kind === "scheme") s = storyStep(W, s, { type: "scheme", value: 3 });
    else if (b.kind === "final") s = storyStep(W, s, { type: "final", actions: ["a", "b", "c"] });
    else s = storyStep(W, s, { type: "next" });
  }
  expect(s.done).toBe(true);
  return s;
}

describe("story v2", () => {
  it("every text key exists", () => {
    const keys: string[] = [];
    const walk = (o: any) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if ((k === "key" || k.endsWith("Key")) && typeof v === "string") keys.push(v); else if (k === "hints" || k === "lines") (v as string[]).forEach((x) => keys.push(x)); else walk(v); } };
    walk(storyJson);
    const missing = keys.filter((k) => !(k in text));
    expect(missing).toEqual([]);
  });
  it("board flags exist in case", () => {
    const ids = new Set(W.flags.map((f) => f.id));
    for (const ch of W.story.chapters) for (const b of ch.beats) if (b.kind === "board") expect(ids.has(b.flag)).toBe(true);
  });
  it("hero ending", () => { const s = play({ c1d: "warn", c2d: "erlan", c3a: "no", c3call: "tell" }); expect(ending(W, s).id).toBe("hero"); expect(s.board.length).toBe(15); });
  it("hooked ending", () => expect(ending(W, play({ c1d: "warn", c2d: "agree", c3a: "join", c3call: "ok", c3b: "obey" })).id).toBe("hooked"));
  it("scammed ending", () => expect(ending(W, play({ c1d: "fill", c2d: "block", c3a: "no", c3call: "ok" })).id).toBe("scammed"));
  it("alone ending", () => expect(ending(W, play({ c1d: "silent", c2d: "agree", c3a: "no", c3call: "ok" })).id).toBe("alone"));
  it("safe ending", () => expect(ending(W, play({ c1d: "silent", c2d: "block", c3a: "no", c3call: "ok" })).id).toBe("safe"));
  it("exit via group then leave", () => { const s = play({ c1d: "warn", c2d: "block", c3a: "join", c3call: "tell", c3b: "leave" }); expect(s.vars.left).toBe(1); expect(ending(W, s).id).toBe("hero"); });
  it("rank grows with flags and good choices", () => {
    const good = play({ c1d: "warn", c2d: "erlan", c3a: "no", c3call: "tell" });
    const bad = play({ c1d: "fill", c2d: "agree", c3a: "join", c3call: "ok", c3b: "obey" });
    expect(rank(W, good).minScore).toBeGreaterThan(rank(W, bad).minScore);
  });
  it("tasks block until done (no timer)", () => {
    let s = initStory();
    for (let i = 0; i < 30; i++) { const b = beat(W, s)!; if (b.kind === "task") break; s = storyStep(W, s, { type: "next" }); }
    const before = s.pc;
    for (let i = 0; i < 5; i++) s = storyStep(W, s, { type: "next" });
    expect(s.pc).toBe(before);
    expect(check(W, s, { opened: "ev_fake_site" })).toBe(false);
  });
  it("chapter lengths are short", () => {
    for (const ch of W.story.chapters) expect(ch.beats.filter((b) => b.kind === "say" || b.kind === "board" || b.kind === "task" || b.kind === "choice").length).toBeLessThan(30);
  });
});

describe("свобода и последствия", () => {
  const to = (pred: (s: StoryState) => boolean) => { let s = storyStep(W, initStory(), { type: "sync" }); for (let i = 0; i < 50 && !pred(s); i++) s = storyStep(W, s, { type: "next" }); return s; };
  it("bad actions are allowed, with reactions and consequences", () => {
    let s = to(() => false);
    s = storyStep(W, s, { type: "free", id: "a_submit_form" });
    expect(s.free.length).toBe(0); // нельзя отправить, не заполнив
    s = storyStep(W, s, { type: "free", id: "a_fill_form" });
    s = storyStep(W, s, { type: "free", id: "a_submit_form" });
    s = storyStep(W, s, { type: "free", id: "a_forward_scam" });
    expect(s.vars.scammed).toBe(1);
    expect(s.msgs.some((m) => m.chat === "mama" && m.key === "free.a_submit_form.r0")).toBe(true);
    expect(s.msgs.some((m) => m.chat === "aiperi" && m.me)).toBe(true);
    const c = chapterConsequences(W, s, 0);
    expect(c.filter((x) => x.tone === "bad").length).toBe(3);
  });
  it("free actions are tied to their chapter and can't repeat", () => {
    let s = to(() => false);
    s = storyStep(W, s, { type: "free", id: "f_timur_share" }); // это действие главы 2
    expect(s.free.length).toBe(0);
    s = storyStep(W, s, { type: "free", id: "f_warn_early" });
    s = storyStep(W, s, { type: "free", id: "f_warn_early" });
    expect(s.free.length).toBe(1);
  });
  it("free submit leads to the scammed ending even with good choices", () => {
    let s = storyStep(W, initStory(), { type: "sync" });
    s = storyStep(W, s, { type: "free", id: "a_fill_form" });
    s = storyStep(W, s, { type: "free", id: "a_submit_form" });
    // доигрываем как «бот»
    for (let i = 0; i < 2000 && !s.done; i++) {
      const b = beat(W, s) as Beat;
      if (b.kind === "task") s = solve(s, b.until);
      else if (b.kind === "choice" || b.kind === "call") s = storyStep(W, s, { type: "choose", option: b.options[0].id });
      else if (b.kind === "scheme") s = storyStep(W, s, { type: "scheme", value: 3 });
      else if (b.kind === "final") s = storyStep(W, s, { type: "final", actions: ["a"] });
      else s = storyStep(W, s, { type: "next" });
    }
    expect(ending(W, s).id).toBe("scammed");
  });
  it("every free/conseq text exists", () => {
    for (const f of W.story.free) { expect(text).toHaveProperty(f.conseqKey); if (f.key) expect(text).toHaveProperty(f.key); }
    for (const c of Object.values(W.story.conseq)) expect(text).toHaveProperty(c.key);
  });
});
