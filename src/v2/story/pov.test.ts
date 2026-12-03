import { describe, expect, it } from "vitest";
import storyJson from "../../content/v2/story.json";
import caseJson from "../../content/case001/case.json";
import ruStory from "../../content/v2/story.ru.json";
import ruPro from "../../content/v2/prologue.ru.json";
import ruNight from "../../content/v2/night.ru.json";
import ky from "../../i18n/lang/ky.json";
import en from "../../i18n/lang/en.json";
import introJson from "../../content/v2/intro.json";
import type { Beat, Story, StoryState } from "./types";
import { initStory, rewindItems, storyStep, beat, type World } from "./engine";
import { audioCandidates, cueAt, introDuration } from "../introTimeline";

const W: World = { story: storyJson as unknown as Story, flags: (caseJson as any).flags };
const ru = { ...ruStory, ...ruPro, ...ruNight } as Record<string, string>;
const langs = { ru, ky: ky as Record<string, string>, en: en as Record<string, string> };
const ch2 = W.story.chapters.find((c) => c.id === "c2")!;
const timurMsgs = W.story.chapters.flatMap((c) => c.beats).filter((b): b is Extract<Beat, { kind: "msg" }> => b.kind === "msg" && !!b.tid && b.from === "timur");

const NOTE = ["skip", "home", "school", "friends"];
function auto(s: StoryState, pickWarm = false, heard = 0): StoryState {
  const b = beat(W, s)!;
  if (b?.kind === "choice" && b.ui === "note") return storyStep(W, s, { type: "choose", option: NOTE[heard] });
  if (s.vars.locked) return storyStep(W, s, { type: "unlock" });
  if (b.kind === "wait") return storyStep(W, s, { type: "timeout" });
  if (b.kind === "choice") { const o = (b.options as any[]).find((x) => (pickWarm ? x.warm : !x.reply)) ?? b.options[0]; return storyStep(W, s, { type: "choose", option: o.id }); }
  return storyStep(W, s, { type: "next" });
}
function toRewind(heard: number, warm: boolean) {
  let s = storyStep(W, initStory(), { type: "sync" });
  for (let g = 0; g < 500 && beat(W, s)?.kind !== "rewind"; g++) s = auto(s, warm, heard);
  return s;
}

describe("один чат дважды", () => {
  it("у каждого сообщения Тимура есть тактика, и она переведена на 3 языка", () => {
    expect(new Set(timurMsgs.map((m) => m.tid))).toEqual(new Set(["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9"]));
    for (const m of timurMsgs) {
      const tac = W.story.tactics?.[m.tid!]; expect(tac, m.tid).toBeTruthy();
      for (const [l, d] of Object.entries(langs)) { expect(d[tac!], `${l}:${tac}`).toBeTruthy(); expect(d[tac + ".d"], `${l}:${tac}.d`).toBeTruthy(); expect(d[m.key!], `${l}:${m.key}`).toBeTruthy(); }
    }
  });
  it("до перемотки ни одной реплики детективов", () => {
    let s = initStory(); s = storyStep(W, s, { type: "sync" }); const seen: string[] = [];
    for (let g = 0; g < 500 && beat(W, s)?.kind !== "rewind"; g++) { seen.push(beat(W, s)!.kind); s = auto(s); }
    expect(seen.filter((k) => k === "say" || k === "board" || k === "task").length).toBeLessThanOrEqual(2); // только «Мы разбираем…» прямо перед перемоткой
    expect(seen.indexOf("say")).toBeGreaterThan(seen.lastIndexOf("choice"));
  });
  it("в каждом ответе Тимуру можно промолчать", () => {
    for (const b of ch2.beats) if (b.kind === "choice" && b.pov) expect(b.options.some((o) => !o.reply)).toBe(true);
  });
  it("перемотка показывает ровно те сообщения, что были в проходе 1", () => {
    for (const warm of [true, false]) {
      const s = toRewind(2, warm);
      const pass1 = s.msgs.filter((m) => m.chat === "timur" && m.tid);
      expect(rewindItems(W, s).map((m) => m.n)).toEqual(pass1.map((m) => m.n));
      expect(rewindItems(W, s).filter((m) => !m.me)).toHaveLength(9);
      expect(rewindItems(W, s).filter((m) => m.me && m.warm).length).toBe(warm ? 6 : 0);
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
