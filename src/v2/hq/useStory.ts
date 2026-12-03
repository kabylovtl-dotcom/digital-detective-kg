import { useCallback, useEffect, useRef, useState } from "react";
import storyJson from "../../content/v2/story.json";
import caseJson from "../../content/case001/case.json";
import type { Story, StoryAction, StoryState } from "../story/types";
import { fastForward, initStory, storyStep, type World } from "../story/engine";
import { asset } from "../../asset";
import { getHeard } from "../introTimeline";
/** Новая история: ответ из «Заметок» вступления подставляется в переменные (только в памяти вкладки). */
const fresh = (): StoryState => { const s = initStory(); s.vars.heard = getHeard(); return s; };

export const W: World = { story: storyJson as unknown as Story, flags: (caseJson as any).flags };
const KEY = "ddkg.v2";
export const START = "ddkg.v2.start";

const CP = "ddkg.v2.cp"; // контрольные точки: состояние в начале каждой главы
const readCp = (): Record<number, StoryState> => { try { return JSON.parse(sessionStorage.getItem(CP) ?? "{}"); } catch { return {}; } };
const saveCp = (ch: number, st: StoryState) => { const cp = readCp(); cp[ch] = st; try { sessionStorage.setItem(CP, JSON.stringify(cp)); } catch { /* */ } };

export function useStory() {
  const [s, setS] = useState<StoryState>(() => {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    const from = Number(sessionStorage.getItem(START) ?? 0); // титул: «начать с главы N»
    const st = saved ? storyStep(W, { free: [], ...saved }, { type: "sync" }) : fastForward(W, storyStep(W, fresh(), { type: "sync" }), from);
    if (!readCp()[st.ch]) saveCp(st.ch, st);
    return st;
  });
  useEffect(() => { sessionStorage.removeItem(START); sessionStorage.setItem(KEY, JSON.stringify(ref.current)); }, []); // начальная глава использована
  const ref = useRef(s); ref.current = s;
  const [epoch, setEpoch] = useState(0); // меняется при переигровке — телефон перерисовывается с нуля
  const put = (n: StoryState) => { ref.current = n; setS(n); sessionStorage.setItem(KEY, JSON.stringify(n)); };
  const act = useCallback((a: StoryAction) => {
    const prev = ref.current;
    const n = storyStep(W, prev, a);
    if (n.ch !== prev.ch) saveCp(n.ch, n);
    put(n);
  }, []);
  const clearPhone = () => { sessionStorage.removeItem("ddkg.v2.route"); sessionStorage.removeItem("ddkg.v2.stack"); };
  /** Переиграть главу с её начала (последствия этой и следующих глав стираются). */
  const replay = (ch: number) => {
    const st = readCp()[ch]; if (!st) return;
    const cp = readCp(); for (const k of Object.keys(cp)) if (Number(k) > ch) delete cp[Number(k)];
    sessionStorage.setItem(CP, JSON.stringify(cp));
    sessionStorage.setItem("ddkg.v2.intro", String(ch - 1));
    clearPhone(); put(st); setEpoch((e) => e + 1);
  };
  const reset = () => {
    sessionStorage.removeItem(CP); sessionStorage.removeItem("ddkg.v2.intro"); clearPhone();
    const n = storyStep(W, fresh(), { type: "sync" }); saveCp(0, n); put(n); setEpoch((e) => e + 1);
  };
  const available = () => Object.keys(readCp()).map(Number).sort();
  return { s, act, reset, replay, epoch, available };
}

const PORTRAITS: Record<string, string[]> = { akylai: ["happy", "serious", "think"], aktan: ["happy", "neutral", "alert"] };
const ALIAS: Record<string, string> = { alert: "serious", neutral: "happy", proud: "happy", think: "neutral", serious: "neutral" };
export function portrait(who: string, mood: string) {
  const ok = PORTRAITS[who] ?? [];
  const m = ok.includes(mood) ? mood : ok.includes(ALIAS[mood]) ? ALIAS[mood] : ok[0];
  return asset(`/art/${who}_${m}.webp`);
}
