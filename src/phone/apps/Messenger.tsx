import { useEffect, useRef, useState } from "react";
import { Drawing } from "../Drawing";
import { getLang, t } from "../../i18n/i18n";
const KB_ROWS = { ru: ["йцукенгшщзх", "фывапролджэ", "ячсмитьбю"], ky: ["йцукеңгшзүх", "фывапролдөж", "ячсмитьбю"], en: ["qwertyuiop", "asdfghjkl", "zxcvbnm"] } as const;
import { charName, useGame } from "../ctx";
import { evalCondition } from "../../engine/conditions";
import { actionAvailable, clockLabel } from "../../engine/engine";
import type { Msg } from "../../engine/types";
import { Chevron, Pause, Play, Search, Send } from "../icons";
import "./telegram.css";
import "../liquid-glass.css";
import { useDrag, rubber } from "../gestures";

/** Нижний лист: закрывается смахиванием вниз. */
function Sheet({ onClose, children, role }: { onClose: () => void; children: React.ReactNode; role?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const set = (y: number, anim = false) => { const e = el.current; if (!e) return; e.style.transition = anim ? "transform .3s cubic-bezier(.2,.9,.3,1)" : "none"; e.style.transform = `translateY(${y}px)`; };
  const g = useDrag({ axis: "y", onMove: (_dx, dy) => set(dy > 0 ? dy : rubber(dy, 0.15)), onEnd: (_dx, dy, _vx, vy) => { if (dy > 70 || vy > 0.5) { set(500, true); setTimeout(onClose, 220); } else set(0, true); } });
  return <div ref={el} className="sheet" role={role} onClick={(e) => e.stopPropagation()} {...g} style={{ touchAction: "none" }}><i className="sheet-grab" aria-hidden />{children}</div>;
}

type G = ReturnType<typeof useGame>;
const fmt = (g: G, tSec: number) => clockLabel(g.c, { ...g.s, elapsed: tSec });
const msgText = (m: Msg) => (m.img ? `🖼 ${t("n.photo")}` : m.voice ? `🎤 ${t("soz.voice")}` : m.parts ? m.parts.map((p) => t(p.textKey)).join(" ") : t(m.textKey ?? ""));
const onlyEmoji = (s: string) => /^\p{Extended_Pictographic}{1,3}$/u.test(s.trim());

// Палитра аватаров и имён в стиле мессенджеров
const AV = [["#FF885E", "#FF516A"], ["#FFCD6A", "#FFA85C"], ["#82B1FF", "#665FFF"], ["#A0DE7E", "#54CB68"], ["#53EDD6", "#28C9B7"], ["#72D5FD", "#2A9EF1"], ["#E0A2F3", "#D669ED"]];
const NAMEC = ["#E1564C", "#E0901F", "#7464F2", "#3BA33D", "#11A39A", "#2C8DD6", "#C14ECF"];
const hue = (id: string) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % AV.length;
function TgAvatar({ id, name, size = 54, brand }: { id: string; name: string; size?: number; brand?: boolean }) {
  const [a, b] = AV[hue(id)];
  const init = name.replace(/[^\p{L}\p{N} ]/gu, "").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "•";
  return <span className="tg-av" style={{ width: size, height: size, fontSize: size * 0.4, background: brand ? "linear-gradient(180deg,#FFB340,#FF6A3D)" : `linear-gradient(180deg, ${a}, ${b})` }} aria-hidden>{init}</span>;
}
const I = {
  compose: <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M13.5 6.5l3 3" stroke="currentColor" strokeWidth="1.8" /></svg>,
  clip: <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8-8a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>,
  mic: <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.7" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>,
  sticker: <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M20 12a8 8 0 1 1-8-8h3l5 5v3Z" stroke="currentColor" strokeWidth="1.7" /><path d="M9 14.5c1.6 1.4 4.4 1.4 6 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /><circle cx="9.5" cy="10" r="1" fill="currentColor" /><circle cx="14.5" cy="10" r="1" fill="currentColor" /></svg>,
  contacts: <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="9" r="4" stroke="currentColor" strokeWidth="1.7" /><path d="M4.5 20c1.2-3.4 4-5 7.5-5s6.3 1.6 7.5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>,
  calls: <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>,
  chats: <svg width="28" height="28" viewBox="0 0 24 24"><path d="M12 3.5c5 0 9 3.4 9 7.6s-4 7.6-9 7.6c-1 0-2-.1-2.9-.4L5 20l1-3.6c-1.9-1.4-3-3.2-3-5.3 0-4.2 4-7.6 9-7.6Z" fill="currentColor" /></svg>,
  settings: <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.7" /><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>,
  check: <svg width="12" height="11" viewBox="0 0 12 11" fill="none"><path d="M1 5.8 4.4 9 11 1.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  checks: <svg width="18" height="11" viewBox="0 0 18 11" fill="none"><path d="M1 5.8 4.4 9 11 1.8M7.5 7.6 9 9l6.8-7.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>,
};

export function Messenger() {
  const { route } = useGame();
  return route.arg ? <ChatView chatId={route.arg} /> : <ChatList />;
}

function ChatList() {
  const g = useGame();
  const { c, s, visible, unread, go, fx, back } = g;
  const [folder, setFolder] = useState<"all" | "groups" | "personal">("all");
  const chats = c.chats.filter((ch) => !ch.hidden || !evalCondition(c, s, ch.hidden))
    .map((ch) => ({ ch, last: visible(ch.id).at(-1) }))
    .filter((x) => x.last || ["mama", "erlan", "aiperi", "teacher"].includes(x.ch.id))
    .filter((x) => folder === "all" || (folder === "groups" ? x.ch.group : !x.ch.group))
    .sort((a, b) => (b.last?.seq ?? -1) - (a.last?.seq ?? -1));
  const total = c.chats.reduce((a, ch) => a + unread(ch.id), 0);
  return (
    <div className="app tg root">
      <header className="tg-top">
        <button className={`tg-edit${fx("nav:back")}`} onClick={back}>{t("tg.edit")}</button>
        <b>{t("soz.chats")}</b>
        <span className="tg-blue">{I.compose}</span>
      </header>
      <div className="tg-search"><Search size={15} /> {t("search.short")}</div>
      <div className="tg-folders" role="tablist">
        {(["all", "groups", "personal"] as const).map((f) => <button key={f} role="tab" aria-selected={folder === f} className={folder === f ? "on" : ""} onClick={() => setFolder(f)}>{t(`tg.f.${f}`)}{f === "all" && total > 0 && <i>{total}</i>}</button>)}
      </div>
      <div className="scroll tg-list" role="list">
        {chats.map(({ ch, last }) => {
          const n = unread(ch.id);
          const from = last && !last.me && last.from !== "system" && ch.group ? t(charName(c, last.from)) : "";
          return (
            <button key={ch.id} role="listitem" className={`tg-row${fx(`chat:${ch.id}`)}`} onClick={() => go({ app: "soz", arg: ch.id })}>
              <TgAvatar id={ch.id} name={t(ch.titleKey)} />
              <div className="tg-meta">
                <div className="tg-l1"><b>{ch.group ? "👥 " : ""}{t(ch.titleKey)}</b><span>{last?.me && <i className="tg-chk">{I.checks}</i>}{last ? fmt(g, last.t) : ""}</span></div>
                <div className="tg-l2">
                  <div className="tg-prev">{from && <b>{from}</b>}<span>{last ? msgText(last) : ""}</span></div>
                  {n > 0 && <span className="tg-badge">{n}</span>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <nav className="tg-tabbar" aria-hidden>
        <span>{I.contacts}<small>{t("tg.contacts")}</small></span>
        <span>{I.calls}<small>{t("tg.calls")}</small></span>
        <span className="on">{I.chats}{total > 0 && <i>{total}</i>}<small>{t("soz.chats")}</small></span>
        <span>{I.settings}<small>{t("app.settings")}</small></span>
      </nav>
    </div>
  );
}

type Opt = { hs: string; label: string };
function markOptions(m: Msg, c: G["c"]): Opt[] {
  const ev = m.ev ?? `chat:${m.chat}`;
  const out: Opt[] = [];
  if (m.senderHs) out.push({ hs: `${ev}#${m.senderHs}`, label: `${t("menu.sender")}: ${t(charName(c, m.from))}` });
  if (m.parts) m.parts.forEach((p) => out.push({ hs: `${ev}#${p.hs ?? p.textKey}`, label: t(p.textKey) }));
  else out.push({ hs: `${ev}#${m.hs ?? m.textKey}`, label: t(m.textKey ?? "") });
  return out;
}

function Voice({ m }: { m: Msg }) {
  const [p, setP] = useState(0);
  const [on, setOn] = useState(false);
  const [tr, setTr] = useState(false);
  const bars = useRef(Array.from({ length: 30 }, (_, i) => 4 + Math.round(Math.abs(Math.sin(i * 1.7 + m.seq)) * 16)));
  useEffect(() => {
    if (!on) return;
    const h = setInterval(() => setP((x) => { if (x >= 1) { setOn(false); setTr(true); return 1; } return x + 0.1 / (m.voice ?? 5); }), 100);
    return () => clearInterval(h);
  }, [on]);
  const sec = Math.round((m.voice ?? 0) * (on || p >= 1 ? p : 1));
  return (
    <div>
      <div className="tg-voice">
        <button className="tg-play" onClick={(e) => { e.stopPropagation(); if (p >= 1) setP(0); setOn(!on); }} aria-label="play">{on ? <Pause size={20} /> : <Play size={20} />}</button>
        <div className="tg-wf-wrap">
          <span className="tg-wf">{bars.current.map((h, i) => <i key={i} className={i / bars.current.length < p ? "on" : ""} style={{ height: h }} />)}</span>
          <small>0:{String(sec).padStart(2, "0")} {!tr && <button className="tg-tr" onClick={(e) => { e.stopPropagation(); setTr(true); }}>→A</button>}</small>
        </div>
      </div>
      {tr && <div className="tg-transcript">{t(m.textKey ?? "")}</div>}
    </div>
  );
}

function ChatView({ chatId }: { chatId: string }) {
  const g = useGame();
  const { c, s, dispatch, visible, typing, markRead, go, toast, fx, unread, back } = g;
  const chat = c.chats.find((x) => x.id === chatId)!;
  const deletedAt = chatId === "erlan" ? s.decisions.find((d) => d.nodeId === "n_group_4" && d.choiceId === "delete")?.at : undefined;
  const msgs = visible(chatId).filter((m) => deletedAt === undefined || m.t > deletedAt);
  const [menu, setMenu] = useState<Msg | null>(null);
  const [picker, setPicker] = useState<Msg | null>(null);
  const [kb, setKb] = useState(false);
  const [draft, setDraft] = useState<{ text: string; shown: number; run: () => void } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  // «Доставлено» (одна галочка) → «прочитано» (две), если у сообщения есть время прочтения
  const [, tick] = useState(0);
  useEffect(() => { const wait = msgs.filter((m) => m.readAt && m.readAt > Date.now()).map((m) => m.readAt! - Date.now()); if (!wait.length) return; const h = setTimeout(() => tick((x) => x + 1), Math.min(...wait) + 50); return () => clearTimeout(h); });
  const allShown = visible(chatId).length === s.messages.filter((m) => m.chat === chatId).length;

  useEffect(() => {
    markRead(chatId);
    const b = boxRef.current;
    const near = !b || b.scrollHeight - b.scrollTop - b.clientHeight < 220;
    if (first.current || near) endRef.current?.scrollIntoView({ block: "end" });
    first.current = false;
  }, [msgs.length, typing[chatId], kb]);
  useEffect(() => {
    for (const m of msgs) if (m.ev && !s.opened.includes(m.ev)) dispatch({ type: "open", id: m.ev });
    if (chatId === "timur" && s.vars.timur_started && !s.opened.includes("ev_timur_chat")) dispatch({ type: "open", id: "ev_timur_chat" });
    if (chatId === "group" && s.vars.in_group && !s.opened.includes("ev_group_chat")) dispatch({ type: "open", id: "ev_group_chat" });
  }, [msgs.length]);
  useEffect(() => {
    if (!draft) return;
    if (draft.shown >= draft.text.length) { const h = setTimeout(() => { draft.run(); setDraft(null); }, 350); return () => clearTimeout(h); }
    const h = setTimeout(() => setDraft({ ...draft, shown: Math.min(draft.text.length, draft.shown + 2) }), 22);
    return () => clearTimeout(h);
  }, [draft]);

  const pendingNode = allShown ? c.nodes.find((n) => n.id === s.pending[chatId]) : undefined;
  const choices = pendingNode?.choices ?? [];
  const shownChoices = [...choices.filter((x) => !x.silent && x.id !== "leave" && x.id !== "block").slice(0, 2), ...choices.filter((x) => x.silent || x.id === "leave" || x.id === "block")];
  const acts = c.actions.filter((a) => a.chat === chatId && !a.hidden && actionAvailable(c, s, a)).slice(0, pendingNode ? 1 : 2);
  const blocked = chatId === "timur" && s.vars.timur_blocked;
  const hasReplies = !blocked && (shownChoices.length > 0 || acts.length > 0);
  const wantsReply = acts.some((a) => fx(`chip:${a.id}`)) || !!pendingNode;
  const isMarked = (m: Msg) => markOptions(m, c).some((o) => s.marked.includes(o.hs));
  const otherUnread = c.chats.filter((x) => x.id !== chatId).reduce((a, x) => a + unread(x.id), 0);
  const members = chat.group ? (chatId === "class" ? 28 : 23) : 0;

  const press = useRef<number>();
  const startPress = (m: Msg) => { press.current = window.setTimeout(() => { navigator.vibrate?.(10); setMenu(m); }, 450); };
  const endPress = () => window.clearTimeout(press.current);
  const act = (id: string) => {
    const a = c.actions.find((x) => x.id === id);
    if (!a || !actionAvailable(c, s, a)) return;
    dispatch({ type: "act", id });
    if (a.toastKey) toast(a.toastKey);
  };
  const say = (text: string, run: () => void, silent?: boolean) => { setKb(false); if (silent) { run(); return; } setDraft({ text, shown: 0, run }); };

  let prevFrom = "";
  return (
    <div className="app tg">
      <header className="tg-head">
        <button className={`tg-back${fx("nav:back")}`} onClick={back} aria-label={t("nav.back")}><Chevron size={24} color="#007AFF" />{otherUnread > 0 ? <span className="tg-bcount">{otherUnread}</span> : <span>{t("soz.chats")}</span>}</button>
        <div className="tg-title"><b>{t(chat.titleKey)}</b><small className={typing[chatId] ? "typing" : ""}>{typing[chatId] ? t("soz.typing") : chat.group ? `${members} ${t("tg.members")}` : t("tg.recently")}</small></div>
        <div className="tg-hright">
          {chatId === "group" && s.vars.in_group ? <button className="tg-ic" aria-label={t("chat.shot")} onClick={() => act("a_shot_group")}>📸</button> : null}
          {chatId === "timur" && !blocked ? <button className="tg-ic" aria-label={t("chat.block")} onClick={() => act("a_block_timur")}>🚫</button> : null}
          <TgAvatar id={chatId} name={t(chat.titleKey)} size={38} brand={chatId === "gyb"} />
        </div>
      </header>
      <div className="scroll tg-wall" aria-live="polite" ref={boxRef} onClick={() => setKb(false)}>
        <div className="tg-pill">{t("soz.today")}</div>
        {deletedAt !== undefined && <div className="tg-pill">{t("chat.deleted")}</div>}
        {msgs.map((m, i) => {
          if (m.system) { prevFrom = ""; return <div key={m.seq} className="tg-pill">{t(m.textKey ?? "")}</div>; }
          const next = msgs[i + 1];
          const tail = !next || next.from !== m.from || !!next.system;
          const gap = prevFrom !== m.from; prevFrom = m.from;
          const txt = msgText(m);
          const big = !m.voice && !m.parts && onlyEmoji(txt);
          const showAv = chat.group && !m.me;
          return (
            <div key={m.seq} className={`tg-line ${m.me ? "out" : "in"}${gap ? " gap" : ""}`}>
              {showAv && <span className="tg-lav">{tail ? <TgAvatar id={m.from} name={t(charName(c, m.from))} size={34} brand={m.from === "gyb"} /> : null}</span>}
              <div className={`tg-b ${m.me ? "out" : "in"}${tail ? " tail" : ""}${big ? " big" : ""}`}
                onPointerDown={() => startPress(m)} onPointerUp={endPress} onPointerLeave={endPress}
                onContextMenu={(e) => { e.preventDefault(); setMenu(m); }}>
                {chat.group && !m.me && gap && <div className="tg-name" style={{ color: NAMEC[hue(m.from)] }}>{t(charName(c, m.from))}</div>}
                {m.img && <div className="tg-img"><Drawing /></div>}
                {m.voice ? <Voice m={m} /> : m.parts ? m.parts.map((p, k) => (
                  <span key={k} className={`part${p.opens ? " link" : ""}${p.opens ? fx(`link:${p.opens}`) : ""}`} onClick={p.opens ? (e) => { e.stopPropagation(); go({ app: "browser", arg: p.opens }); } : undefined}>{t(p.textKey)}{" "}</span>
                )) : <span>{m.img ? t(m.textKey ?? "") : txt}</span>}
                <span className="tg-time">{fmt(g, m.t)}{m.me && <i className={m.readAt && m.readAt > Date.now() ? "tg-one" : ""}>{m.readAt && m.readAt > Date.now() ? I.check : I.checks}</i>}</span>
                {isMarked(m) && <span className="tg-mark" aria-label={t("menu.marked")}>🔍</span>}
                {!m.me && m.ev && fx(`mark:${m.ev}`) && !isMarked(m) && <button className={`markbtn${fx(`mark:${m.ev}`)}`} aria-label={t("menu.mark")} onClick={(e) => { e.stopPropagation(); setPicker(m); }}>🔍</button>}
              </div>
              {(m.forward || m.report) && c.actions.some((x) => (x.id === m.forward || x.id === m.report) && actionAvailable(c, s, x)) && (
                <button className="tg-share" aria-label={t("menu.forward")} onClick={(e) => { e.stopPropagation(); setMenu(m); }}>↪</button>
              )}
            </div>
          );
        })}
        {typing[chatId] && <div className="tg-line in gap">{chat.group && <span className="tg-lav" />}<div className="tg-b in tail tg-typing" aria-label={t("soz.typing")}><i /><i /><i /></div></div>}
        <div ref={endRef} />
      </div>
      {!blocked && chatId !== "call" && (
        <div className={`tg-input${hasReplies && wantsReply && !kb && !draft ? " focus" : ""}`}>
          <span className="tg-gray">{I.clip}</span>
          <button className={`tg-field${draft ? " filled" : ""}`} onClick={() => hasReplies && setKb(!kb)} aria-label={t("soz.replies")}>
            {draft ? <>{draft.text.slice(0, draft.shown)}<span className="caret" /></> : t("soz.msgPh")}
            {!draft && <span className="tg-gray tg-st">{I.sticker}</span>}
          </button>
          {draft ? <span><Send /></span> : <span className="tg-gray">{I.mic}</span>}
        </div>
      )}
      {kb && hasReplies && (
        <div className="kb" role="dialog" aria-label={t("soz.chooseReply")}>
          <div className="sugg">
            <div className="lbl">{t("soz.chooseReply")}</div>
            {shownChoices.map((ch) => <button key={ch.id} className={`${ch.silent ? "quiet" : ""}${ch.id === "leave" || ch.id === "block" ? "safe" : ""}`}
              onClick={() => say(t(ch.textKey), () => dispatch({ type: "choose", nodeId: pendingNode!.id, choiceId: ch.id }), ch.silent || ch.id === "leave" || ch.id === "block")}>{t(ch.textKey)}</button>)}
            {acts.map((a) => <button key={a.id} className={`${a.id === "a_leave_group" ? "safe" : ""}${fx(`chip:${a.id}`)}`} onClick={() => say(t(a.textKey), () => act(a.id), a.id === "a_leave_group")}>{t(a.textKey)}</button>)}
          </div>
          {KB_ROWS[getLang()].map((r, i) => <div key={i} className="row">{i === 2 && <span className="f">⇧</span>}{[...r].map((k) => <span key={k}>{k}</span>)}{i === 2 && <span className="f">⌫</span>}</div>)}
          <div className="row"><span className="f">123</span><span className="f">🙂</span><span className="w">{t("kb.space")}</span><span className="f">⏎</span></div>
        </div>
      )}
      {menu && (
        <div className="sheet-bg" onClick={() => setMenu(null)}>
          <Sheet role="menu" onClose={() => setMenu(null)}>
            {menu.forward && c.actions.some((a) => a.id === menu.forward && actionAvailable(c, s, a)) && <button role="menuitem" onClick={() => { act(menu.forward!); setMenu(null); }}>↪ {t("menu.forward")}</button>}
            {menu.report && c.actions.some((a) => a.id === menu.report && actionAvailable(c, s, a)) && <button role="menuitem" onClick={() => { act(menu.report!); setMenu(null); }}>⚠️ {t("menu.report")}</button>}
            <button role="menuitem" onClick={() => { toast("toast.copied"); setMenu(null); }}>📋 {t("menu.copy")}</button>
            {!menu.me && <button role="menuitem" onClick={() => { setPicker(menu); setMenu(null); }}>🔍 {t("menu.mark")}</button>}
            <button role="menuitem" className="muted" onClick={() => setMenu(null)}>{t("menu.cancel")}</button>
          </Sheet>
        </div>
      )}
      {picker && (
        <div className="sheet-bg" onClick={() => setPicker(null)}>
          <Sheet onClose={() => setPicker(null)}>
            <h4>{t("menu.whatSuspicious")}</h4>
            {markOptions(picker, c).map((o) => {
              const on = s.marked.includes(o.hs);
              return <button key={o.hs} className={on ? "on" : ""} aria-pressed={on} onClick={() => { dispatch({ type: "mark", hotspot: o.hs }); toast(on ? "toast.unmarked" : "toast.marked"); navigator.vibrate?.(15); }}>{on ? "🔍 " : "○ "}{o.label}</button>;
            })}
            <button className="muted" onClick={() => setPicker(null)}>✓</button>
          </Sheet>
        </div>
      )}
    </div>
  );
}
