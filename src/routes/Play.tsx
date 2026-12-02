import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import caseJson from "../content/case001/case.json";
import type { Case, GameAction, GameState, Msg } from "../engine/types";
import { currentAct, initialState, step } from "../engine/engine";
import { clockToMinutes, correctFlagIds, gameMinutes } from "../engine/conditions";
import { typingDelay } from "../engine/scheduler";
import { setLang, t, useLang } from "../i18n/i18n";
import { Ctx, type GameCtx, type Route } from "../phone/ctx";
import { PhoneShell } from "../phone/PhoneShell";
import { HomeScreen } from "../phone/HomeScreen";
import { Notification } from "../phone/Notification";
import { Messenger } from "../phone/apps/Messenger";
import { Browser } from "../phone/apps/Browser";
import { Search } from "../phone/apps/Search";
import { Lenta } from "../phone/apps/Lenta";
import { Contacts } from "../phone/apps/Contacts";
import { Notes } from "../phone/apps/Notes";
import { Circle } from "../phone/apps/Circle";
import { Settings } from "../phone/apps/Settings";
import { Ending } from "./Ending";
import { LockScreen } from "../phone/LockScreen";
import { CallScreen } from "../phone/CallScreen";
import { evalCondition } from "../engine/conditions";
import { TestForm } from "./Test";
import { session, type RoomControl } from "../net/api";
import { queue } from "../net/queue";
import { startHeartbeat } from "../net/heartbeat";

const C = caseJson as unknown as Case;
const SKEY = "ddkg.game";
const URGENT = new Set(["ten_min", "extend"]);
// ?speed=N — ускорение для репетиции тренера (только без комнаты)
const SPEED = sessionStorage.getItem("ddkg.team") ? 1 : Math.min(60, Math.max(1, Number(new URLSearchParams(location.search).get("speed")) || 1));

import { sound as sfx } from "../sound";
const beep = () => sfx.notify();

export default function Play() {
  useLang();
  const team = session.team();
  const [s, setS] = useState<GameState>(() => JSON.parse(sessionStorage.getItem(SKEY) ?? "null") ?? initialState(C));
  const sRef = useRef(s); sRef.current = s;
  const [started, setStarted] = useState(s.elapsed > 0);
  const [route, setRoute] = useState<Route>({ app: "home" });
  const [stack, setStack] = useState<Route[]>([]);
  const [toastKey, setToastKey] = useState<string | null>(null);
  const [notif, setNotif] = useState<Msg | null>(null);
  const [shake, setShake] = useState(false);
  const [sound, setSoundState] = useState(true);
  const [control, setControl] = useState<RoomControl | null>(null);
  const [net, setNet] = useState<boolean | null>(team ? false : null);
  const [finalOpen, setFinalOpen] = useState(false);
  const [finalText, setFinalText] = useState(["", "", ""]);
  const [tests, setTests] = useState<{ pre?: number[]; post?: number[] }>(() => JSON.parse(sessionStorage.getItem("ddkg.tests") ?? "{}"));
  const testsRef = useRef(tests); testsRef.current = tests;
  const saveTest = (k: "pre" | "post", a: number[]) => { const n = { ...testsRef.current, [k]: a }; setTests(n); sessionStorage.setItem("ddkg.tests", JSON.stringify(n)); };

  // ---- движок
  const dispatch = useCallback((a: GameAction) => {
    const { state, events } = step(C, sRef.current, a);
    sRef.current = state; setS(state);
    sessionStorage.setItem(SKEY, JSON.stringify(state));
    if (team) queue.push(events);
  }, []);

  // ---- показ сообщений с «печатает…»
  const [upTo, setUpTo] = useState<Record<string, number>>(() => {
    const o: Record<string, number> = {};
    for (const m of s.messages) o[m.chat] = Math.max(o[m.chat] ?? 0, m.seq);
    return o;
  });
  const [readTo, setReadTo] = useState<Record<string, number>>(upTo);
  const [typing, setTyping] = useState<Record<string, boolean>>({});
  const typingRef = useRef<Record<string, boolean>>({});
  const routeRef = useRef(route); routeRef.current = route;
  const soundRef = useRef(sound); soundRef.current = sound;
  const paused = control?.status === "PAUSED";

  useEffect(() => {
    if (paused) return;
    const byChat: Record<string, Msg[]> = {};
    for (const m of s.messages) (byChat[m.chat] ??= []).push(m);
    for (const [chat, list] of Object.entries(byChat)) {
      const next = list.find((m) => m.seq > (upTo[chat] ?? 0));
      if (!next || typingRef.current[chat]) continue;
      if (next.me || next.system) { setUpTo((u) => ({ ...u, [chat]: next.seq })); if (next.me) setReadTo((r) => ({ ...r, [chat]: next.seq })); continue; }
      typingRef.current[chat] = true; setTyping((x) => ({ ...x, [chat]: true }));
      if (soundRef.current && routeRef.current.arg === chat) sfx.typing();
      const text = next.parts ? next.parts.map((p) => t(p.textKey)).join(" ") : t(next.textKey ?? "");
      window.setTimeout(() => {
        typingRef.current[chat] = false;
        setTyping((x) => ({ ...x, [chat]: false }));
        setUpTo((u) => ({ ...u, [chat]: next.seq }));
        const here = routeRef.current.app === "soz" && routeRef.current.arg === chat;
        if (!here && chat !== "call") setNotif(next);
        if (soundRef.current) { navigator.vibrate?.(30); beep(); }
        if (URGENT.has(next.hs ?? "")) { setShake(true); setTimeout(() => setShake(false), 450); }
      }, typingDelay(text, next.delayMs));
    }
  }, [s.messages, upTo, paused]);

  useEffect(() => { if (!notif) return; const h = setTimeout(() => setNotif(null), 3800); return () => clearTimeout(h); }, [notif]);
  useEffect(() => { if (!toastKey) return; const h = setTimeout(() => setToastKey(null), 2200); return () => clearTimeout(h); }, [toastKey]);

  useEffect(() => { if (started && sound && !s.finished) sfx.ambientOn(); else sfx.ambientOff(); return () => sfx.ambientOff(); }, [started, sound, s.finished]);

  // ---- игровые часы
  const waiting = !!team && (!control || control.status === "LOBBY" || control.status === "PRETEST");
  const endMin = clockToMinutes(C.clock.end, C.clock.start);
  useEffect(() => {
    if (!started || paused || waiting || finalOpen || s.finished) return;
    const h = setInterval(() => {
      const cur = sRef.current;
      if (gameMinutes(C, cur) >= endMin) return;
      dispatch({ type: "tick", dt: SPEED });
      if (cur.elapsed - cur.lastActionAt >= 180) dispatch({ type: "idle" });
    }, 1000);
    return () => clearInterval(h);
  }, [started, paused, waiting, finalOpen, s.finished]);

  // финал: после 00:22 или по команде тренера
  useEffect(() => {
    if (s.finished || finalOpen) return;
    const m = gameMinutes(C, s);
    if ((s.vars.final && m >= clockToMinutes(C.clock.finalAt, C.clock.start) + 2) || m >= endMin || control?.status === "ENDED") setFinalOpen(true);
  }, [s.elapsed, control?.status]);

  // ---- сеть
  const applied = useRef<Set<string>>(new Set(JSON.parse(sessionStorage.getItem("ddkg.applied") ?? "[]")));
  const lastVersion = useRef(-1);
  useEffect(() => {
    if (!team) return;
    const summary = () => {
      const st = sRef.current;
      return {
        currentNode: `${currentAct(C, st)}`, openedEvidence: st.opened, foundFlags: correctFlagIds(C, st),
        wrongFlags: st.marked.filter((h) => !C.flags.some((f) => `${f.evidenceId}#${f.hotspot}` === h)),
        links: st.links, vars: st.vars, decisions: st.decisions.slice(-60), ending: st.ending, finalActions: st.finalActions,
        lastActionAt: st.lastActionAt, elapsed: st.elapsed,
        preTest: testsRef.current.pre, postTest: testsRef.current.post,
      };
    };
    return startHeartbeat(team.code, team.teamId, summary, (ctl) => {
      if (ctl.version === lastVersion.current) return;
      lastVersion.current = ctl.version;
      setControl(ctl);
      for (const inj of ctl.injects) {
        const k = `inj:${inj.id}:${inj.at}`;
        if (!applied.current.has(k)) { applied.current.add(k); dispatch({ type: "inject", id: inj.id }); }
      }
      for (const h of ctl.hints.filter((x) => x.teamId === team.teamId)) {
        const k = `hint:${h.hintId}:${h.at}`;
        if (!applied.current.has(k)) { applied.current.add(k); dispatch({ type: "hint", id: h.hintId }); }
      }
      sessionStorage.setItem("ddkg.applied", JSON.stringify([...applied.current]));
    }, setNet);
  }, []);

  // ---- навигация
  const [locked, setLocked] = useState(() => sessionStorage.getItem("ddkg.unlocked") !== "1");
  const go = useCallback((r: Route) => { setStack((st) => [...st, routeRef.current]); setRoute(r); }, []);
  const home = () => { setStack([]); setRoute({ app: "home" }); };
  const unlock = (chat?: string) => { setLocked(false); sessionStorage.setItem("ddkg.unlocked", "1"); navigator.vibrate?.(10); if (chat) { setStack([{ app: "home" }, { app: "soz" }]); setRoute({ app: "soz", arg: chat }); } };

  // ---- цель (Live Activity) и фокус внимания
  const objective = !s.finished && started && !locked ? C.objectives.find((o) => evalCondition(C, s, o.when) && !evalCondition(C, s, o.done)) : undefined;
  const focusSet = useMemo(() => new Set(objective?.focus ?? []), [objective?.id]);
  const [backFocus, setBackFocus] = useState(false);
  useEffect(() => {
    const h = setTimeout(() => {
      const any = !!document.querySelector(".screen .focus:not(.backbtn)");
      const want = !!objective && !any && route.app !== "home";
      if (want !== backFocus) setBackFocus(want);
    }, 50);
    return () => clearTimeout(h);
  });
  const islandTap = () => { const a = objective?.focus.find((f) => f.startsWith("app:"))?.slice(4); if (a) { setStack([{ app: "home" }]); setRoute({ app: a as Route["app"] }); } };

  // ---- звонок
  const [callOpen, setCallOpen] = useState(false);
  useEffect(() => { if (s.vars.call_mama) setCallOpen(true); }, [s.vars.call_mama]);
  const back = useCallback(() => { setStack((st) => { const p = st.at(-1) ?? { app: "home" }; setRoute(p); return st.slice(0, -1); }); }, []);

  const ctx: GameCtx = useMemo(() => ({
    c: C, s, dispatch, route, go, back, toast: setToastKey,
    visible: (chat) => s.messages.filter((m) => m.chat === chat && m.seq <= (upTo[chat] ?? 0)),
    typing,
    unread: (chat) => s.messages.filter((m) => m.chat === chat && !m.me && m.seq <= (upTo[chat] ?? 0) && m.seq > (readTo[chat] ?? 0)).length,
    markRead: (chat) => setReadTo((r) => (r[chat] === upTo[chat] ? r : { ...r, [chat]: upTo[chat] ?? 0 })),
    fx: (id) => ((id === "nav:back" ? backFocus : focusSet.has(id)) ? " focus" : ""),
    sound, setSound: setSoundState,
  }), [s, route, upTo, readTo, typing, sound, focusSet, backFocus]);

  const App = { home: HomeScreen, soz: Messenger, lenta: Lenta, browser: Browser, search: Search, contacts: Contacts, notes: Notes, circle: Circle, settings: Settings }[route.app];
  const again = () => { sessionStorage.removeItem(SKEY); location.reload(); };

  return (
    <Ctx.Provider value={ctx}>
      <PhoneShell light={started && !locked && route.app !== "home" && !callOpen && !s.finished ? true : !!s.finished} shake={shake} net={net} objective={objective} onIsland={islandTap} onHome={home} inCall={callOpen} onBack={route.app !== "home" ? back : undefined}>
        <App key={route.app + (route.arg ?? "")} />
        {started && <LockScreen out={!locked} onUnlock={unlock} notes={s.messages.filter((m) => !m.me && m.chat !== "call" && m.seq <= (upTo[m.chat] ?? 0))} />}
        {callOpen && !s.finished && <CallScreen onClose={() => setCallOpen(false)} />}
        {notif && !locked && <Notification key={notif.seq} m={notif} onClose={() => setNotif(null)} />}
        {toastKey && <div className="toast" role="status">{t(toastKey)}</div>}
        {!started && (
          <div className="overlay sheetish wallpaper">
            <div className="iossheet">
              <div className="grab" />
              <h2>🕵️ {t("warn.title")}</h2>
              <div className="card2"><p>{t("warn.mission")}</p></div>
              <p style={{ fontSize: 14 }}>{t("warn.text")}</p>
              <p style={{ fontSize: 14, color: "#8E8E93" }}>{t("warn.how")}</p>
              <div className="row" style={{ flexWrap: "nowrap" }}>{(["ru", "ky"] as const).map((l) => <button key={l} className="btn ghost" style={{ flex: 1 }} onClick={() => setLang(l)}>{t(`lang.${l}`)}</button>)}</div>
              <button className="btn" onClick={() => { setStarted(true); beep(); }}>{t("warn.go")}</button>
            </div>
          </div>
        )}
        {started && waiting && <div className="overlay"><div className="iosalert"><div className="in"><h3>{t("wait.title")}</h3><p>{t("wait.text")}</p></div></div></div>}
        {paused && <div className="overlay"><div className="iosalert"><div className="in"><h3>⏸</h3><p>{t("paused")}</p></div></div></div>}
        {finalOpen && !s.finished && (
          <div className="overlay sheetish">
            <div className="iossheet">
              <div className="grab" />
              <h2>{t("final.title")}</h2>
              <p>{t("final.q")}</p>
              {finalText.map((v, i) => <textarea key={i} rows={2} maxLength={200} value={v} placeholder={`${t("final.ph")} ${i + 1}`} aria-label={`${t("final.ph")} ${i + 1}`}
                onChange={(e) => setFinalText((x) => x.map((y, j) => (j === i ? e.target.value : y)))} />)}
              <button className="btn" onClick={() => dispatch({ type: "finish", actions: finalText })}>{t("final.send")}</button>
            </div>
          </div>
        )}
        {s.finished && <Ending c={C} s={s} onAgain={team ? undefined : again} />}
        {started && control?.status === "PRETEST" && !tests.pre && <TestForm phase="pre" onDone={(a) => saveTest("pre", a)} />}
        {started && control?.status === "POSTTEST" && !tests.post && <TestForm phase="post" onDone={(a) => saveTest("post", a)} />}
      </PhoneShell>
    </Ctx.Provider>
  );
}
