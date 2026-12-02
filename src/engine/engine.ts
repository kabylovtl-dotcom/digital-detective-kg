import type { Action, Case, GameAction, GameEvent, GameState, StoryNode } from "./types";
import { clockToMinutes, evalCondition, gameMinutes } from "./conditions";
import { applyEffect, clamp } from "./effects";
import { pickEnding } from "./endings";

export function initialState(c: Case): GameState {
  return {
    caseId: c.id, elapsed: 0, vars: { ...c.initialVars }, opened: [], unlocked: [], marked: [], links: [],
    decisions: [], fired: [], firedTriggers: [], usedActions: [], messages: [], pending: {}, praised: [],
    seq: 0, lastActionAt: 0, finished: false,
  };
}

const CIRCLE_KEYS = ["c_mama", "c_erlan", "c_aiperi", "c_class", "c_teacher"];

function recompute(s: GameState) {
  const avg = CIRCLE_KEYS.reduce((a, k) => a + (s.vars[k] ?? 0), 0) / CIRCLE_KEYS.length;
  s.vars.circle = clamp(Math.round(avg));
}

function nodeChat(n: StoryNode) { return n.chat ?? n.messages?.[0]?.chat ?? "class"; }

function fireNode(c: Case, s: GameState, id: string, ev: GameEvent[]) {
  const n = c.nodes.find((x) => x.id === id);
  if (!n || s.fired.includes(id)) return;
  s.fired.push(id);
  ev.push({ t: s.elapsed, type: "node", payload: { id } });
  for (const m of n.messages ?? []) s.messages.push({ ...m, seq: ++s.seq, t: s.elapsed, nodeId: id });
  if (n.choices?.length) s.pending[nodeChat(n)] = id;
  runEffects(c, s, n.effects ?? [], ev);
}

function runEffects(c: Case, s: GameState, effects: NonNullable<StoryNode["effects"]>, ev: GameEvent[]) {
  const gotos: string[] = [];
  for (const e of effects) applyEffect(c, s, e, gotos);
  recompute(s);
  for (const g of gotos) fireNode(c, s, g, ev);
}

/** Прогоняет триггеры и узлы по времени/условиям, пока что-то меняется. */
function settle(c: Case, s: GameState, ev: GameEvent[]) {
  for (let guard = 0; guard < 20; guard++) {
    let changed = false;
    for (const tr of c.triggers) {
      const once = tr.once !== false;
      if (once && s.firedTriggers.includes(tr.id)) continue;
      if (evalCondition(c, s, tr.when)) {
        if (once) s.firedTriggers.push(tr.id);
        runEffects(c, s, tr.do, ev);
        if (once) changed = true;
      }
    }
    for (const n of c.nodes) {
      if (s.fired.includes(n.id) || (!n.at && !n.after)) continue;
      const timeOk = !n.at || gameMinutes(c, s) >= clockToMinutes(n.at, c.clock.start);
      if (timeOk && evalCondition(c, s, n.after)) { fireNode(c, s, n.id, ev); changed = true; }
    }
    if (!changed) break;
  }
}

export function actionAvailable(c: Case, s: GameState, a: Action): boolean {
  if (s.finished) return false;
  if (a.once !== false && s.usedActions.includes(a.id)) return false;
  return evalCondition(c, s, a.available);
}

export function evidenceAvailable(c: Case, s: GameState, id: string): boolean {
  const e = c.evidence.find((x) => x.id === id);
  if (!e) return false;
  return !e.unlock || s.unlocked.includes(id) || evalCondition(c, s, e.unlock);
}

/** Чистая функция: step(case, state, action) → новое состояние + события для тренера. */
export function step(c: Case, prev: GameState, action: GameAction): { state: GameState; events: GameEvent[] } {
  const s: GameState = structuredClone(prev);
  const ev: GameEvent[] = [];
  if (s.finished && action.type !== "tick") return { state: s, events: ev };
  const userAction = action.type !== "tick" && action.type !== "inject" && action.type !== "hint" && action.type !== "idle";
  if (userAction) s.lastActionAt = s.elapsed;

  switch (action.type) {
    case "tick": {
      if (s.finished) break;
      s.elapsed += action.dt;
      if (s.fired.length === 0) fireNode(c, s, c.startNode, ev);
      break;
    }
    case "open": {
      if (!evidenceAvailable(c, s, action.id)) break;
      if (!s.opened.includes(action.id)) { s.opened.push(action.id); ev.push({ t: s.elapsed, type: "open", payload: { id: action.id } }); }
      break;
    }
    case "mark": {
      const i = s.marked.indexOf(action.hotspot);
      if (i >= 0) s.marked.splice(i, 1);
      else {
        s.marked.push(action.hotspot);
        const flag = c.flags.find((f) => `${f.evidenceId}#${f.hotspot}` === action.hotspot);
        if (flag) s.vars.doubt = clamp((s.vars.doubt ?? 0) + 1);
        ev.push({ t: s.elapsed, type: "mark", payload: { hotspot: action.hotspot, ok: !!flag } });
        // Мягкое подкрепление: ≥3 верных флага на одной улике (SPEC §6.5)
        if (flag && !s.praised.includes(flag.evidenceId)) {
          const n = c.flags.filter((f) => f.evidenceId === flag.evidenceId && s.marked.includes(`${f.evidenceId}#${f.hotspot}`)).length;
          if (n >= 3 && s.praised.length === 0) {
            s.praised.push(flag.evidenceId);
            applyEffect(c, s, { notify: { from: "erlan", textKey: "erlan.praise" } }, []);
          }
        }
      }
      break;
    }
    case "link": {
      const [a, b] = [action.a, action.b].sort();
      if (a === b) break;
      const i = s.links.findIndex(([x, y]) => x === a && y === b);
      if (i >= 0) s.links.splice(i, 1);
      else {
        s.links.push([a, b]);
        const ok = c.links.find((l) => [l.a, l.b].sort().join() === [a, b].join());
        if (ok) { s.vars.doubt = clamp((s.vars.doubt ?? 0) + 1); if (ok.setVar) s.vars[ok.setVar] = 1; }
        ev.push({ t: s.elapsed, type: "link", payload: { a, b, ok: !!ok } });
      }
      break;
    }
    case "choose": {
      const n = c.nodes.find((x) => x.id === action.nodeId);
      const ch = n?.choices?.find((x) => x.id === action.choiceId);
      if (!n || !ch || s.pending[nodeChat(n)] !== n.id) break;
      delete s.pending[nodeChat(n)];
      s.decisions.push({ nodeId: n.id, choiceId: ch.id, at: s.elapsed });
      if (!ch.silent) s.messages.push({ seq: ++s.seq, t: s.elapsed, chat: nodeChat(n), from: "me", textKey: ch.textKey, me: true });
      ev.push({ t: s.elapsed, type: "choose", payload: { node: n.id, choice: ch.id } });
      runEffects(c, s, ch.effects, ev);
      if (ch.next) fireNode(c, s, ch.next, ev);
      break;
    }
    case "act": {
      const a = c.actions.find((x) => x.id === action.id);
      if (!a || !actionAvailable(c, s, a)) break;
      s.usedActions.push(a.id);
      s.decisions.push({ nodeId: "action", choiceId: a.id, at: s.elapsed });
      if (a.chat) s.messages.push({ seq: ++s.seq, t: s.elapsed, chat: a.chat, from: "me", textKey: a.textKey, me: true });
      ev.push({ t: s.elapsed, type: "act", payload: { id: a.id } });
      runEffects(c, s, a.effects, ev);
      break;
    }
    case "inject": {
      if (c.injects.includes(action.id)) { fireNode(c, s, action.id, ev); }
      break;
    }
    case "hint": {
      const key = c.hints[action.id];
      if (key) applyEffect(c, s, { notify: { from: "erlan", textKey: key } }, []);
      break;
    }
    case "idle": {
      const key = !s.opened.includes("ev_official_site") ? c.hints.official
        : s.vars.timur_started && !s.opened.includes("ev_lenta_timur") ? c.hints.timur : c.hints.circle;
      if (key) applyEffect(c, s, { notify: { from: "erlan", textKey: key } }, []);
      s.lastActionAt = s.elapsed;
      break;
    }
    case "finish": {
      s.finalActions = (action.actions ?? []).map((x) => x.slice(0, 200));
      s.finished = true;
      s.ending = pickEnding(c, s);
      ev.push({ t: s.elapsed, type: "ending", payload: { id: s.ending } });
      return { state: s, events: ev };
    }
  }
  settle(c, s, ev);
  return { state: s, events: ev };
}

/** Текущий акт для мониторинга. */
export function currentAct(c: Case, s: GameState): number {
  if (s.finished) return 4;
  const m = gameMinutes(c, s);
  if (m >= clockToMinutes(c.clock.finalAt, c.clock.start)) return 4;
  if (m >= clockToMinutes("23:30", c.clock.start)) return 3;
  if (m >= clockToMinutes("22:30", c.clock.start)) return 2;
  return 1;
}

export function clockLabel(c: Case, s: GameState): string {
  const base = clockToMinutes(c.clock.start, "00:00");
  const t = Math.floor(base + gameMinutes(c, s)) % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

export function battery(c: Case, s: GameState): number {
  const total = clockToMinutes(c.clock.end, c.clock.start);
  return Math.max(9, Math.round(64 - (55 * gameMinutes(c, s)) / total));
}
