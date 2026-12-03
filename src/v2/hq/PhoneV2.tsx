import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import caseJson from "../../content/case001/case.json";
import type { Case, GameAction, GameState, Msg, Objective } from "../../engine/types";
import type { StoryAction, StoryState } from "../story/types";
import { clockMin, freeAvailable } from "../story/engine";
import { LockScreen } from "../../phone/LockScreen";
import { W } from "./useStory";
import { t } from "../../i18n/i18n";
import { Ctx, type GameCtx, type Route } from "../../phone/ctx";
import { PhoneShell } from "../../phone/PhoneShell";
import { HomeScreen } from "../../phone/HomeScreen";
import { Notification } from "../../phone/Notification";
import { Messenger } from "../../phone/apps/Messenger";
import { Browser } from "../../phone/apps/Browser";
import { Search } from "../../phone/apps/Search";
import { Lenta } from "../../phone/apps/Lenta";
import { Contacts } from "../../phone/apps/Contacts";
import { Notes } from "../../phone/apps/Notes";
import { Circle } from "../../phone/apps/Circle";
import { Settings } from "../../phone/apps/Settings";
import { typingDelay } from "../../engine/scheduler";
import { sound } from "../../sound";

const C0 = caseJson as unknown as Case;
// В v2 телефон — только инструмент: никаких ответов-чипов и сюжетных узлов v1.
const CBASE: Case = { ...C0, actions: [], nodes: [], objectives: [], chats: C0.chats.filter((c) => c.id !== "call").map((c) => ({ ...c, hidden: undefined })) };
/** Свободные действия главы → «действия» телефона (кнопки сайта, меню сообщения, ответы на клавиатуре). */
function caseFor(st: StoryState): Case {
  const actions = freeAvailable(W, st).map((d) => ({ id: d.id, chat: d.chat, textKey: d.key ?? d.id, hidden: !d.chat, effects: [], toastKey: d.toastKey }));
  return { ...CBASE, actions, chats: CBASE.chats.filter((c) => st.hidden?.[c.id] !== -1) }; // вышел из чата — его больше нет в списке
}
/** Удалил переписку — старые сообщения пропали; вышел из чата — пропал весь чат. */
const gone = (st: StoryState, m: { chat: string; n: number }) => { const h = st.hidden?.[m.chat]; return h != null && (h < 0 || m.n <= h); };
const MIN = 10; // «секунд» на игровую минуту — только для подписи времени

/** Переводит состояние истории в вид, понятный приложениям телефона из v1. */
/** Когда сообщение появилось на экране — для «доставлено → прочитано». */
const deliveredAt = new Map<number, number>();
function facade(st: StoryState, shown: number): GameState {
  const base = 0;
  let cur = base;
  const all = st.msgs.filter((m) => m.chat !== "call" && m.n <= shown).map((m) => ({ gone: gone(st, m),
    seq: m.n, chat: m.chat, from: m.from, t: (cur = m.at ? clockMin(m.at) * MIN : cur + MIN * 0.6), img: m.img, textKey: m.key, ev: m.ev, forward: m.forward, report: m.report, hs: m.hs, senderHs: m.senderHs, voice: m.voice, system: m.system, me: m.me, readAt: m.seen ? (m.hist ? 1 : (deliveredAt.get(m.n) ?? 0) + m.seen) : undefined,
    parts: m.parts?.map((p) => ({ textKey: p.key, hs: p.hs, opens: p.opens })),
  }));
  const now = all.at(-1)?.t ?? base; // часы идут по всем сообщениям, даже удалённым
  const messages: Msg[] = all.filter((m) => !m.gone).map(({ gone: _, ...m }) => m);
  const iso = st.vars.isolation ?? 0;
  const vars: Record<string, number> = {
    ...st.vars, timur_blocked: st.vars.blocked ?? 0, filled: st.vars.filled ?? 0, submitted: st.vars.scammed ?? 0,
    c_mama: Math.max(1, 6 - iso + (st.vars.told ? 2 : 0)), c_erlan: st.vars.obeyed ? 1 : Math.max(1, 6 - iso + (st.chosen.includes("c2d:erlan") ? 3 : 0)),
    c_aiperi: 6 - Math.floor(iso / 2), c_class: st.vars.warned ? 7 : 3, c_teacher: 4, c_timur: st.vars.trust ? 7 : 2, c_group: 7,
  };
  return {
    caseId: "case001", elapsed: Math.max(now, st.vars.clock != null ? st.vars.clock * MIN : 0), vars, opened: st.opened, unlocked: [], marked: st.marked, links: st.links,
    decisions: st.vars.obeyed ? [{ nodeId: "n_group_4", choiceId: "delete", at: base }] : [], fired: [], firedTriggers: [], usedActions: (st.free ?? []).map((f) => f.id),
    messages, pending: {}, praised: [], seq: st.n, lastActionAt: 0, finished: false,
  };
}

export function PhoneV2({ st, act, focus, goalKey, onRevealDone, onNewEvidence, onAnx, onGlitch, follow }: { follow?: string; st: StoryState; act: (a: StoryAction) => void; focus: string[]; goalKey?: string; onRevealDone: (done: boolean) => void; onNewEvidence?: () => void; onAnx?: (level: number) => void; onGlitch?: (level: number) => void }) {
  const [route, setRoute] = useState<Route>(() => JSON.parse(sessionStorage.getItem("ddkg.v2.route") ?? '{"app":"home"}'));
  const [stack, setStack] = useState<Route[]>(() => JSON.parse(sessionStorage.getItem("ddkg.v2.stack") ?? "[]"));
  useEffect(() => { sessionStorage.setItem("ddkg.v2.route", JSON.stringify(route)); sessionStorage.setItem("ddkg.v2.stack", JSON.stringify(stack)); }, [route, stack]);
  const [toastKey, setToastKey] = useState<string | null>(null);
  const [notif, setNotif] = useState<Msg | null>(null);
  const [shown, setShown] = useState(() => st.n); // после перезагрузки всё уже доставлено
  const [typingChat, setTypingChat] = useState<string | null>(null);
  const [readTo, setReadTo] = useState<Record<string, number>>({});
  const routeRef = useRef(route); routeRef.current = route;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current?.parentElement; if (!el) return;
    const fit = () => { const r = el.getBoundingClientRect(); const k = Math.min((r.height - 24) / 852, (r.width - 24) / 393, 1.15); box.current?.style.setProperty("--k", String(Math.max(0.45, k))); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);

  // Поочерёдная доставка: сначала пауза, чтобы прочитать предыдущее, потом «печатает…», потом сообщение
  const pending = st.msgs.filter((m) => m.n > shown);
  const textOf = (m: StoryState["msgs"][number]) => (m.parts ? m.parts.map((p) => t(p.key)).join(" ") : t(m.key ?? ""));
  useEffect(() => {
    onRevealDone(pending.length === 0);
    if (!pending.length) return;
    const m = pending[0];
    const prev = st.msgs.find((x) => x.n === shown);
    const read = m.delay ?? (prev && !prev.me ? Math.min(2400, Math.max(900, textOf(prev).split(/\s+/).length * 260)) : 700);
    if (m.hist) { const h = setTimeout(() => setShown(m.n), 0); return () => clearTimeout(h); }
    if (m.me || m.system || m.chat === "call") { const h = setTimeout(() => { deliveredAt.set(m.n, Date.now()); setShown(m.n); }, m.delay ?? (m.me ? 300 : 900)); return () => clearTimeout(h); }
    let h2 = 0;
    const h1 = window.setTimeout(() => {
      setTypingChat(m.chat);
      h2 = window.setTimeout(() => {
        setTypingChat(null); deliveredAt.set(m.n, Date.now()); setShown(m.n);
        if (st.vars.pov && m.from === "timur") sound.warm(); // тепло приходит вместе с Тимуром
        const here = routeRef.current.app === "soz" && routeRef.current.arg === m.chat;
        if (!here && !st.vars.locked) { const g = facade(st, m.n).messages.find((x) => x.seq === m.n); if (g) setNotif(g); }
        if (m.glitch) onGlitch?.(m.glitch);
        navigator.vibrate?.(m.anx ? [25, 60, 25, 60, 25] : 25); sound.notify();
        if (m.anx) onAnx?.(m.anx);
      }, m.typing ?? Math.min(3400, Math.max(1200, textOf(m).length * 40)));
    }, read);
    return () => { clearTimeout(h1); clearTimeout(h2); };
  }, [st.msgs.length, shown]);
  useEffect(() => { if (!notif) return; const h = setTimeout(() => setNotif(null), 5000); return () => clearTimeout(h); }, [notif]);
  useEffect(() => { if (!toastKey) return; const h = setTimeout(() => setToastKey(null), 2000); return () => clearTimeout(h); }, [toastKey]);

  const s = useMemo(() => facade(st, shown), [st, shown]);
  const dispatch = useCallback((a: GameAction) => {
    if (a.type === "open") act({ type: "open", id: a.id });
    else if (a.type === "mark") { act({ type: "mark", hs: a.hotspot }); onNewEvidence?.(); }
    else if (a.type === "link") act({ type: "link", a: a.a, b: a.b });
    else if (a.type === "act") act({ type: "free", id: a.id });
  }, [act]);
  const go = useCallback((r: Route) => { setStack((x) => [...x, routeRef.current]); setRoute(r); }, []);
  const back = useCallback(() => setStack((x) => { setRoute(x.at(-1) ?? { app: "home" }); return x.slice(0, -1); }), []);
  const home = () => { setStack([]); setRoute({ app: "home" }); };

  const focusSet = new Set(focus);
  const [backFocus, setBackFocus] = useState(false);
  useEffect(() => {
    const h = setTimeout(() => {
      const any = !!document.querySelector(".hq-phone .screen .focus:not(.backbtn)");
      const want = focus.length > 0 && !any && route.app !== "home";
      if (want !== backFocus) setBackFocus(want);
    }, 50);
    return () => clearTimeout(h);
  });

  const ctx: GameCtx = {
    c: caseFor(st), s, dispatch, route, go, back, toast: setToastKey,
    visible: (chat) => s.messages.filter((m) => m.chat === chat),
    typing: typingChat ? { [typingChat]: true } : {},
    unread: (chat) => s.messages.filter((m) => m.chat === chat && !m.me && m.seq > (readTo[chat] ?? 0)).length,
    markRead: (chat) => { const last = s.messages.filter((m) => m.chat === chat).at(-1)?.seq ?? 0; if ((readTo[chat] ?? 0) !== last) setReadTo((r) => ({ ...r, [chat]: last })); },
    fx: (id) => ((id === "nav:back" ? backFocus : focusSet.has(id)) ? " focus" : ""),
    sound: true, setSound: () => {},
  };
  // Экран погас: телефон лежит, пока не напишет Тимур. Тап по уведомлению — сразу в его чат.
  const lockNotes = st.vars.locked ? s.messages.filter((m) => m.chat === "timur" && !m.me) : [];
  const unlock = () => { act({ type: "unlock" }); setStack([{ app: "home" }]); setRoute({ app: "soz", arg: "timur" }); };
  // Открытые чаты — для ожиданий «послушал папу» (chat:papa и chat:papa:<глава>)
  useEffect(() => {
    if (route.app !== "soz" || !route.arg) return;
    for (const id of [`chat:${route.arg}`, `chat:${route.arg}:${st.ch}`]) if (!st.opened.includes(id)) act({ type: "open", id });
  }, [route.app, route.arg, st.ch]);
  // Решение в чате — телефон сам открывает этот чат, чтобы было видно, на что отвечаешь
  useEffect(() => { if (follow && !(routeRef.current.app === "soz" && routeRef.current.arg === follow)) { setStack([{ app: "home" }]); setRoute({ app: "soz", arg: follow }); } }, [follow]);
  const App = { home: HomeScreen, soz: Messenger, lenta: Lenta, browser: Browser, search: Search, contacts: Contacts, notes: Notes, circle: Circle, settings: Settings }[route.app];
  const objective = goalKey ? ({ id: goalKey, textKey: goalKey, focus } as unknown as Objective) : undefined;
  const islandTap = () => { const a = focus.find((f) => f.startsWith("app:"))?.slice(4); if (a) { setStack([{ app: "home" }]); setRoute({ app: a as Route["app"] }); } };
  return (
    <Ctx.Provider value={ctx}>
      <div className="hq-phone" ref={box}>
        <PhoneShell embedded light={route.app !== "home"} shake={false} net={null} objective={objective} onIsland={islandTap} onHome={home} inCall={false} onBack={route.app !== "home" ? back : undefined}>
          <App key={route.app + (route.arg ?? "")} />
          {!!st.vars.locked && <LockScreen out={false} notes={lockNotes} onUnlock={unlock} />}
          {!!st.vars.locked && lockNotes.length === 0 && <div className="n-off" aria-hidden />}
          {notif && <Notification key={notif.seq} m={notif} onClose={() => setNotif(null)} />}
          {toastKey && <div className="toast" role="status">{t(toastKey)}</div>}
        </PhoneShell>
      </div>
    </Ctx.Provider>
  );
}
