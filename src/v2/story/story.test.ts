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
type Pick = (b: Extract<Beat, { kind: "choice" }>) => string;
/** Один шаг игрока: разблокировать, дождаться, выбрать, «дальше». */
export function step(s: StoryState, pick: Pick = (b) => b.options[0].id): StoryState {
  const b = beat(W, s)!;
  if (s.vars.locked) return storyStep(W, s, { type: "unlock" });
  if (b.kind === "wait") return storyStep(W, s, { type: "timeout" });
  if (b.kind === "choice") return storyStep(W, s, { type: "choose", option: pick(b) });
  return storyStep(W, s, { type: "next" });
}
export function playAll(pick: Pick = (b) => b.options[0].id): StoryState {
  let s = storyStep(W, initStory(), { type: "sync" });
  for (let i = 0; i < 500 && !s.done; i++) s = step(s, pick);
  return s;
}
const c2 = W.story.chapters.find((c) => c.id === "c2")!;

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
    expect(c2.beats.some((b) => b.kind === "say" || b.kind === "task" || b.kind === "board")).toBe(false);
  });
  it("в каждом ответе можно промолчать", () => {
    for (const ch of W.story.chapters) for (const b of ch.beats) if (b.kind === "choice") expect(b.options.some((o) => !o.reply)).toBe(true);
  });
  it("экран гаснет в 00:13, Тимур пишет, ответ — только после разблокировки", () => {
    let s = storyStep(W, initStory(), { type: "sync" });
    for (let i = 0; i < 80 && !s.vars.locked; i++) s = step(s);
    expect(s.vars.clock).toBe(clockMin("00:13"));
    expect(s.msgs.at(-1)?.from).toBe("timur");
    s = storyStep(W, s, { type: "unlock" });
    expect(s.vars.locked).toBe(0);
  });
  it("ожидание не застревает: таймаут ведёт дальше", () => {
    let s = storyStep(W, initStory(), { type: "sync" });
    for (let i = 0; i < 300 && beat(W, s)!.kind !== "wait"; i++) s = step(s);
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
    const g = c2.beats.filter((b): b is Extract<Beat, { kind: "msg" }> => b.kind === "msg" && b.from === "timur" && !!b.tid).map((b) => b.glitch ?? 0);
    expect(Math.max(...g)).toBe(3); expect(g.at(-1)).toBe(3);
  });
  it("четыре главы: «Тихий», «Тот, кто заметил», «Ближе», финал", () => {
    expect(W.story.chapters.map((c) => c.id)).toEqual(["c1", "c2", "c3", "c4"]);
    for (const c of W.story.chapters) expect(text[c.titleKey], c.titleKey).toBeTruthy();
  });
  it("глава 3: Тимур добавляет Нурса в канал на любом пути", () => {
    for (const id of ["join", "no", "silent", "del", "leave", "talk"]) {
      const s = playAll((b) => (b.options.find((o) => o.id === id) ?? b.options.at(-1)!).id);
      expect(s.msgs.some((m) => m.chat === "group" && m.system), id).toBe(true);
    }
  });
  it("удалил переписку — старое скрыто; вышел из класса — чата нет", () => {
    const s = playAll((b) => (b.options.find((o) => ["del", "leave"].includes(o.id)) ?? b.options.at(-1)!).id);
    expect(s.hidden?.timur).toBeGreaterThan(0);
    expect(s.hidden?.class).toBe(-1);
  });
  it("заметка: вопрос «когда тебя не слышали» задаёт персонализацию", () => {
    for (const [id, h] of [["home", 1], ["school", 2], ["friends", 3], ["skip", 0]] as const) {
      const s = playAll((b) => (b.ui === "note" ? id : b.options.at(-1)!.id));
      expect(s.vars.heard).toBe(h);
    }
  });
  it("написал маме — отдельная концовка «Ты написал маме»", () => {
    const s = playAll((b) => (b.options.find((o) => o.id === "talk") ?? b.options.at(-1)!).id);
    expect(ending(W, s).id).toBe("talked");
  });
  it("«Напиши Нурсу» и имена: ничего не уходит и не сохраняется", async () => {
    const fs = await import("node:fs");
    const src = fs.readFileSync("src/v2/night/Finale.tsx", "utf8");
    expect(src).not.toMatch(/sessionStorage|localStorage|fetch\(|indexedDB|sendBeacon|act\(/);
    const s = playAll();
    expect(JSON.stringify(s)).not.toMatch(/n\.wn|n\.nm/);
  });
});

import { fastForward } from "./engine";
describe("старт с любой главы", () => {
  it("промотка доводит до начала нужной главы с настоящей историей в телефоне", () => {
    for (const ch of [1, 2, 3]) {
      const s = fastForward(W, storyStep(W, initStory(), { type: "sync" }), ch);
      expect(s.ch).toBe(ch); expect(s.done).toBe(false);
      expect(s.msgs.some((m) => m.chat === "class")).toBe(true);
    }
    const s = fastForward(W, storyStep(W, initStory(), { type: "sync" }), 3);
    expect(s.msgs.filter((m) => m.tid && m.chat === "timur" && !m.me)).toHaveLength(9); // перемотке есть что показать
  });
});
