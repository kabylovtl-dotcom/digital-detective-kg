import { describe, expect, it } from "vitest";
import storyJson from "../../content/v2/story.json";
import caseJson from "../../content/case001/case.json";
import ruStory from "../../content/v2/story.ru.json";
import ruPro from "../../content/v2/prologue.ru.json";
import ky from "../../i18n/lang/ky.json";
import en from "../../i18n/lang/en.json";
import introJson from "../../content/v2/intro.json";
import type { Beat, Story, StoryState } from "./types";
import { initStory, rewindItems, storyStep, beat, type World } from "./engine";
import { audioCandidates, cueAt, introDuration } from "../introTimeline";

const W: World = { story: storyJson as unknown as Story, flags: (caseJson as any).flags };
const ru = { ...ruStory, ...ruPro } as Record<string, string>;
const langs = { ru, ky: ky as Record<string, string>, en: en as Record<string, string> };
const ch2 = W.story.chapters[1];
const timurMsgs = ch2.beats.filter((b): b is Extract<Beat, { kind: "msg" }> => b.kind === "msg" && !!b.tid && b.from === "timur");

/** Проходит главу 1 «как придётся», чтобы попасть в главу 2. */
function toChapter2(heard: number): StoryState {
  let s = initStory(); s.vars.heard = heard; s = storyStep(W, s, { type: "sync" });
  for (let g = 0; g < 2000 && s.ch < 1; g++) s = auto(s);
  return s;
}
function auto(s: StoryState, pickWarm = false): StoryState {
  const b = beat(W, s)!;
  if (b.kind === "task") { // выполнить задачу напрямую
    const u = b.until as any; let n = s;
    const fix = (c: any) => { if (c.opened) n = storyStep(W, n, { type: "open", id: c.opened }); if (c.linked) n = storyStep(W, n, { type: "link", a: c.linked[0], b: c.linked[1] }); if (c.all) c.all.forEach(fix); if (c.any) fix(c.any[0]); if (c.marked) for (const f of W.flags.filter((x) => x.evidenceId === c.marked).slice(0, c.gte)) n = storyStep(W, n, { type: "mark", hs: `${f.evidenceId}#${f.hotspot}` }); if (c.flag) { const f = W.flags.find((x) => x.id === c.flag)!; n = storyStep(W, n, { type: "mark", hs: `${f.evidenceId}#${f.hotspot}` }); } };
    fix(u); return n;
  }
  if (b.kind === "choice" || b.kind === "call") { const o = (b.options as any[]).find((x) => (pickWarm ? x.warm : !x.reply)) ?? b.options[0]; return storyStep(W, s, { type: "choose", option: o.id }); }
  if (b.kind === "scheme") return storyStep(W, s, { type: "scheme", value: 3 });
  if (b.kind === "final") return storyStep(W, s, { type: "final", actions: [] });
  return storyStep(W, s, { type: "next" });
}
function toRewind(heard: number, warm: boolean) {
  let s = toChapter2(heard);
  for (let g = 0; g < 500 && beat(W, s)?.kind !== "rewind"; g++) s = auto(s, warm);
  return s;
}

describe("один чат дважды", () => {
  it("у каждого сообщения Тимура есть тактика, и она переведена на 3 языка", () => {
    expect(new Set(timurMsgs.map((m) => m.tid))).toEqual(new Set(["t1", "t2", "t3", "t4", "t5", "t6"]));
    for (const m of timurMsgs) {
      const tac = W.story.tactics?.[m.tid!]; expect(tac, m.tid).toBeTruthy();
      for (const [l, d] of Object.entries(langs)) { expect(d[tac!], `${l}:${tac}`).toBeTruthy(); expect(d[tac + ".d"], `${l}:${tac}.d`).toBeTruthy(); expect(d[m.key!], `${l}:${m.key}`).toBeTruthy(); }
    }
  });
  it("в проходе 1 детективов нет: до перемотки ни одной реплики героев", () => {
    const i0 = ch2.beats.findIndex((b) => b.kind === "pov"), i1 = ch2.beats.findIndex((b) => b.kind === "rewind");
    expect(i0).toBeGreaterThanOrEqual(0); expect(i1).toBeGreaterThan(i0);
    expect(ch2.beats.slice(i0, i1).some((b) => b.kind === "say" || b.kind === "task" || b.kind === "board")).toBe(false);
  });
  it("в каждом ответе Тимуру можно промолчать", () => {
    for (const b of ch2.beats) if (b.kind === "choice" && b.pov) expect(b.options.some((o) => !o.reply)).toBe(true);
  });
  it("перемотка показывает ровно те сообщения, что были в проходе 1", () => {
    for (const warm of [true, false]) {
      const s = toRewind(2, warm);
      const pass1 = s.msgs.filter((m) => m.chat === "timur");
      expect(rewindItems(W, s).map((m) => m.n)).toEqual(pass1.map((m) => m.n));
      expect(rewindItems(W, s).filter((m) => !m.me)).toHaveLength(6);
      expect(rewindItems(W, s).filter((m) => m.me && m.warm).length).toBe(warm ? 6 : 0);
      expect(s.vars.pov).toBe(1);
      expect(storyStep(W, s, { type: "next" }).vars.pov).toBe(0);
    }
  });
});

describe("персонализация", () => {
  it("«не хочу отвечать» даёт нейтральный текст, остальные — свой", () => {
    const keyOf = (h: number) => toRewind(h, false).msgs.find((m) => m.tid === "t2" && !m.me)!;
    expect(keyOf(0).key).toBe("c2.t2.none"); expect(keyOf(0).personal).toBeFalsy();
    expect(keyOf(1).key).toBe("c2.t2.home"); expect(keyOf(2).key).toBe("c2.t2.school"); expect(keyOf(3).key).toBe("c2.t2.friends");
    expect(keyOf(3).personal).toBe(true);
  });
});

describe("вступление", () => {
  it("работает без аудио: длительность и субтитры берутся из JSON", () => {
    expect(introDuration(null)).toBe(introJson.durationMs);
    expect(introDuration(NaN)).toBe(introJson.durationMs);
    expect(cueAt(introJson.cues, 0)).toBeNull(); // тишина в начале
    expect(cueAt(introJson.cues, introJson.cues[0].from + 1)).toBe("intro.s1");
    expect(cueAt(introJson.cues, introJson.cues.at(-1)!.from + 1)).toBe("intro.s7");
    for (const c of introJson.cues) for (const [l, d] of Object.entries(langs)) expect(d[c.key], `${l}:${c.key}`).toBeTruthy();
    for (const k of ["intro.credit", "intro.start", "trainer.q1", "trainer.note"]) for (const [l, d] of Object.entries(langs)) expect(d[k], `${l}:${k}`).toBeTruthy();
  });
  it("нет файла на языке — запасной ky", () => {
    expect(audioCandidates("en")).toEqual(["/audio/intro-mother-en.mp3", "/audio/intro-mother-ky.mp3"]);
    expect(audioCandidates("ky")).toEqual(["/audio/intro-mother-ky.mp3"]);
  });
});
