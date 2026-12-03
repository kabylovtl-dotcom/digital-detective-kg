import { describe, it, expect } from "vitest";
import storyJson from "../../content/v2/story.json";
import ruStory from "../../content/v2/story.ru.json";
import ruPro from "../../content/v2/prologue.ru.json";
import ruNight from "../../content/v2/night.ru.json";
import caseJson from "../../content/case001/case.json";
import type { Beat, Story, StoryState } from "./types";
import { beat, clockMin, ending, initStory, rank, storyStep, type World } from "./engine";

const W: World = { story: storyJson as unknown as Story, flags: (caseJson as any).flags };
const text = { ...ruStory, ...ruPro, ...ruNight } as Record<string, string>;

/** Игрок без звука и без вступления: только «дальше», ожидания по таймауту, ответы по политике. */
export function playAll(pick: (b: Extract<Beat, { kind: "choice" }>) => string = (b) => b.options[0].id, heard = 0): StoryState {
  let s = initStory(); s.vars.heard = heard; s = storyStep(W, s, { type: "sync" });
  for (let i = 0; i < 500 && !s.done; i++) {
    const b = beat(W, s)!;
    if (s.vars.locked) s = storyStep(W, s, { type: "unlock" });
    else if (b.kind === "wait") s = storyStep(W, s, { type: "timeout" });
    else if (b.kind === "choice") s = storyStep(W, s, { type: "choose", option: pick(b) });
    else s = storyStep(W, s, { type: "next" });
  }
  return s;
}

describe("ночная история", () => {
  it("каждый ключ текста есть", () => {
    const keys: string[] = [];
    const walk = (o: any) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if ((k === "key" || k.endsWith("Key") || k === "reply") && typeof v === "string") keys.push(v); else walk(v); } };
    walk(storyJson);
    expect(keys.filter((k) => !(k in text))).toEqual([]);
  });
  it("проходится целиком без звука, без вступления и без единого обязательного действия", () => {
    const s = playAll();
    expect(s.done).toBe(true);
    expect(ending(W, s)).toBeTruthy(); expect(rank(W, s)).toBeTruthy();
  });
  it("в главе 2 нет детективов: ни реплик, ни задач, ни доски", () => {
    const c2 = W.story.chapters[0];
    expect(c2.beats.some((b) => b.kind === "say" || b.kind === "task" || b.kind === "board")).toBe(false);
  });
  it("в каждом ответе можно промолчать", () => {
    for (const ch of W.story.chapters) for (const b of ch.beats) if (b.kind === "choice") expect(b.options.some((o) => !o.reply)).toBe(true);
  });
  it("экран гаснет в 00:13, Тимур пишет, ответ — только после разблокировки", () => {
    let s = storyStep(W, initStory(), { type: "sync" });
    for (let i = 0; i < 50 && !s.vars.locked; i++) s = storyStep(W, s, { type: beat(W, s)!.kind === "wait" ? "timeout" : "next" });
    expect(s.vars.clock).toBe(clockMin("00:13"));
    expect(s.msgs.at(-1)?.from).toBe("timur");
    s = storyStep(W, s, { type: "unlock" });
    expect(s.vars.locked).toBe(0);
  });
  it("ожидание не застревает: таймаут ведёт дальше", () => {
    let s = storyStep(W, initStory(), { type: "sync" });
    for (let i = 0; i < 20 && beat(W, s)!.kind !== "wait"; i++) s = storyStep(W, s, { type: "next" });
    expect(beat(W, s)!.kind).toBe("wait");
    const pc = s.pc; s = storyStep(W, s, { type: "next" }); expect(s.pc).toBe(pc);
    s = storyStep(W, s, { type: "timeout" }); expect(s.pc).not.toBe(pc);
  });
  it("время: после полуночи — позже, а не раньше", () => { expect(clockMin("21:40")).toBe(0); expect(clockMin("23:47")).toBe(127); expect(clockMin("00:13")).toBe(153); });
  it("концовки без «Game Over»: тёплые ответы, молчание, сомнение", () => {
    const by = (id: string) => (b: Extract<Beat, { kind: "choice" }>) => (b.options.find((o) => o.id === id) ?? b.options[0]).id;
    expect(ending(W, playAll(by("warm"))).id).toBe("warm");
    expect(ending(W, playAll(by("silent"))).id).toBe("silent");
    expect(ending(W, playAll(by("cool"))).id).toBe("doubt");
    for (const e of W.story.endings) expect(text[e.key]).not.toMatch(/game over|проиграл/i);
  });
  it("глюки нарастают к концу главы", () => {
    const g = W.story.chapters[0].beats.filter((b): b is Extract<Beat, { kind: "msg" }> => b.kind === "msg" && b.from === "timur" && !!b.tid).map((b) => b.glitch ?? 0);
    expect(Math.max(...g)).toBe(3); expect(g.at(-1)).toBe(3);
  });
});
