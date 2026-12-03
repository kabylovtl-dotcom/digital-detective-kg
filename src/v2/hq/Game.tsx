import { useEffect, useState } from "react";
import { t, useLang } from "../../i18n/i18n";
import caseJson from "../../content/case001/case.json";
import type { Beat, StoryState } from "../story/types";
import { beat, chapter, chapterConsequences, ending, foundFlags, rank } from "../story/engine";
import { useStory, W, portrait } from "./useStory";
import { PhoneV2 } from "./PhoneV2";
import { hotspotTextKey } from "../../phone/hotspots";
import type { Case } from "../../engine/types";
import { navigate } from "../../nav";
import { sound, sfx } from "../../sound";
import "../v2.css";
import "./hq.css";
import "../../styles/night.css";
import "../../phone/night-phone.css";
import { NightFx } from "../night/NightFx";
import { Pause } from "../night/Pause";
import { warmthOf } from "../night/fx";
import { Line } from "../night/Line";
import { TimurPhone } from "../night/TimurPhone";
import { OutCall, NoteSheet, WriteNurs, Names } from "../night/Finale";
import { check } from "../story/engine";
import { Hero, type HeroMood } from "../Hero";
import { World3D, isMobile } from "../world/World3D";
import { Rewind } from "./Rewind";

const SOLVED_AFTER = [1, 3, 4, 4];
const FOCUS = [0, 2, 3, -1];

const C = caseJson as unknown as Case;
const CAT: Record<string, string> = { source: "🔎", url: "🌐", pressure: "⏰", data: "🪪", fake_social_proof: "🎭", isolation: "🧊", belonging: "🫂", us_vs_them: "⚔️", secrecy: "🤫", injustice: "😠", escalation: "📈" };
const flagDef = (id: string) => C.flags.find((f) => f.id === id)!;

function useTypewriter(text: string) {
  const [n, setN] = useState(0);
  useEffect(() => { setN(0); const h = setInterval(() => setN((x) => { if (x >= text.length) return x; if (x % 4 === 0) sfx.tick(); return x + 1; }), 22); return () => clearInterval(h); }, [text]);
  return { shown: text.slice(0, n), done: n >= text.length, finish: () => setN(text.length) };
}

/* ---------- напарник ---------- */
function lastSpeaker(st: StoryState) {
  const beats = chapter(W, st).beats.slice(0, st.pc + 1).reverse();
  const b = beats.find((x) => x.kind === "say" || x.kind === "board") as Extract<Beat, { kind: "say" }> | undefined;
  return b ? { who: b.who, mood: b.kind === "say" ? b.mood : "think" } : { who: "akylai" as const, mood: "happy" as const };
}
function Partner({ st, onHint, nudge }: { st: StoryState; onHint: () => void; nudge?: boolean }) {
  const b = beat(W, st);
  const sp = lastSpeaker(st);
  const task = b?.kind === "task" ? b : undefined;
  return (
    <aside className="partner">
      <div className="p-card">
        <img src={portrait(sp.who, sp.mood)} alt="" />
        <div className="p-name">{t(`who.${sp.who}`)}</div>
      </div>
      {task && <div className="goal"><small>{t("ui.goal")}</small>{t(task.key)}</div>}
      {task && st.hintLevel > 0 && <div className={`hint-bubble${nudge ? " nudge" : ""}`}>💡 {t(task.hints[st.hintLevel - 1])}</div>}
      {task && st.hintLevel < 3 && <button className="v2btn ghost small" onClick={onHint}>💡 {t("ui.hint")} {st.hintLevel + 1}/3</button>}
      <div className="rules-mini">{["Көр", "Текшер", "Ойлон", "Коргон"].map((w) => <span key={w}>{w}</span>)}</div>
    </aside>
  );
}

/* ---------- доска улик ---------- */
const SCHEME = ["fund", "dinara", "timur", "group"];
function Board({ st, schemeMode, onScheme }: { st: StoryState; schemeMode: boolean; onScheme: (n: number) => void }) {
  const notes = st.marked.filter((m) => !st.board.some((b) => { const f = flagDef(b); return `${f.evidenceId}#${f.hotspot}` === m; }));
  const [got, setGot] = useState<number>(st.vars.scheme ? st.vars.scheme + 1 : 0);
  const [bad, setBad] = useState<string | null>(null);
  return (
    <aside className="board">
      <h3>📌 {t("ui.board")} <small>{st.board.length}</small></h3>
      {schemeMode && (
        <div className="scheme">
          <svg className="threads" viewBox="0 0 100 20" preserveAspectRatio="none">{[0, 1, 2].map((i) => i < got - 1 && <line key={i} x1={12.5 + i * 25} y1="10" x2={37.5 + i * 25} y2="10" />)}</svg>
          {SCHEME.map((n, i) => (
            <button key={n} className={`snode${i < got ? " on" : ""}${bad === n ? " bad" : ""}`} onClick={() => {
              if (i === got) { const g = got + 1; setGot(g); navigator.vibrate?.(15); if (g >= 2) onScheme(g - 1); }
              else if (i > got) { setBad(n); setTimeout(() => setBad(null), 400); }
            }}>{["💸", "🎭", "🙂", "🔒"][i]}<span>{t(`end.scheme.${n}`)}</span></button>
          ))}
        </div>
      )}
      <div className="cards">
        {st.board.map((id, i) => { const f = flagDef(id); return (
          <div key={id} className="fcard" style={{ ["--r" as string]: `${(i % 3 - 1) * 1.5}deg` }}>
            <span className="pin" /><b>{CAT[f.category]} {t(f.titleKey)}</b><small>{t(`cat.${f.category}`)}</small>
          </div>); })}
        {notes.map((m) => <div key={m} className="note">🔍 {t(hotspotTextKey(C, m))}</div>)}
        {st.board.length + notes.length === 0 && <p className="muted">{t("notes.emptyMarked")}</p>}
      </div>
    </aside>
  );
}

/* ---------- оверлеи ---------- */
function Dialogue({ who, mood, text, flag, onNext }: { who: string; mood: string; text: string; flag?: string; onNext: () => void }) {
  const tw = useTypewriter(text);
  const f = flag ? flagDef(flag) : undefined;
  return (
    <div className="dlg-layer" onClick={() => (tw.done ? onNext() : tw.finish())}>
      <Hero who={who as "akylai" | "aktan"} mood={mood as HeroMood} speaking={!tw.done} side={who === "akylai" ? "left" : "right"} className="dlg-hero" />
      {f && tw.done && <div className="flag-fly"><span className="pin" /><div>{CAT[f.category]}</div><b>{t(f.titleKey)}</b><p>{t(f.explainKey)}</p><small>{t("ui.flagNew")}</small></div>}
      <div className="dbox">
        <img className="portrait" src={portrait(who, mood)} alt="" />
        <div className="dtext">
          <div className={`dname ${who}`}>{t(`who.${who}`)}</div>
          <p>{tw.shown}</p>
          {tw.done && <div className="tap">▼ {t("ui.next")}</div>}
        </div>
      </div>
    </div>
  );
}

function Choice({ b, onPick }: { b: Extract<Beat, { kind: "choice" }>; onPick: (id: string) => void }) {
  return (
    <div className="modal-layer">
      <div className="decision">
        <div className="m-chapter">{t("ui.decision")}</div>
        <h2>{t(b.key)}</h2>
        <div className="opts">{b.options.map((o, i) => (
          <button key={o.id} className="opt" style={{ animationDelay: `${i * 0.12}s` }} onClick={() => { navigator.vibrate?.(20); sfx.choose(); onPick(o.id); }}>
            <span className="oi">{o.icon}</span><span>{t(o.key)}</span>
          </button>))}
        </div>
      </div>
    </div>
  );
}

function Call({ st, b, onPick }: { st: StoryState; b: Extract<Beat, { kind: "call" }>; onPick: (id: string) => void }) {
  const [phase, setPhase] = useState<"ring" | "talk">("ring");
  const [line, setLine] = useState(0);
  useEffect(() => { if (phase !== "ring") return; sfx.ring(); navigator.vibrate?.([300, 150, 300]); const h = setInterval(() => { sfx.ring(); navigator.vibrate?.([300, 150, 300]); }, 2000); return () => clearInterval(h); }, [phase]);
  useEffect(() => { if (phase === "talk" && line < b.lines.length) { const h = setTimeout(() => setLine((x) => x + 1), 1600); return () => clearTimeout(h); } }, [phase, line]);
  return (
    <div className="modal-layer">
      <div className="call v2call">
        <div className="avatar" style={{ width: 96, height: 96, fontSize: 36 }}>{t(C.characters.find((c) => c.id === b.from)!.nameKey).slice(0, 1)}</div>
        <h2>{t(C.characters.find((c) => c.id === b.from)!.nameKey)}</h2>
        <div className="sub">{phase === "ring" ? t("call.incoming") : "00:" + String(5 + line * 4).padStart(2, "0")}</div>
        {phase === "talk" && <div className="subs">{b.lines.slice(0, line).map((k) => <p key={k}>{t(k)}</p>)}</div>}
        {phase === "talk" && line >= b.lines.length && <div className="opts">{b.options.map((o) => <button key={o.id} onClick={() => onPick(o.id)}>{t(o.key)}</button>)}</div>}
        {phase === "ring" && <div className="btns"><div className="rb"><button className="acc" style={{ margin: "0 auto" }} onClick={() => setPhase("talk")}>📞</button>{t("call.accept")}</div></div>}
      </div>
    </div>
  );
}

/** «Сейчас ты — Нурс»: детективы уходят, подсказок нет. */
function PovCard({ text, onGo }: { text: string; onGo: () => void }) {
  return (
    <div className="pov-card">
      <h1>{text}</h1>
      <p>{t("c2.pov.sub")}</p>
      <button className="v2btn primary" onClick={onGo}>📱 {t("c2.pov.go")}</button>
    </div>
  );
}
/** Ответ Нурса в проходе 1: варианты как подсказки клавиатуры, «промолчать» всегда есть. Ничего не оценивается. */
function Reply({ st, b, onPick }: { st: StoryState; b: Extract<Beat, { kind: "choice" }>; onPick: (id: string) => void }) {
  const last = b.tid ? [...st.msgs].reverse().find((m) => !m.me && !m.system && (b.chat ? m.chat === b.chat : m.tid === b.tid)) : undefined;
  return (
    <div className="pov-reply">
      {last && <div className="pr-quote"><b>{t(`char.${last.from}`)}</b>{last.img ? `🖼 ${t("n.photo")}` : t(last.key ?? "")}</div>}
      <div className="pr-opts">{b.options.map((o) => (
        <button key={o.id} className={o.reply ? "" : "silent"} onClick={() => { navigator.vibrate?.(10); onPick(o.id); }}>{t(o.key)}</button>
      ))}</div>
    </div>
  );
}
function Trainer({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-layer" onClick={onClose}>
      <div className="conseq trainer" onClick={(e) => e.stopPropagation()}>
        <h2>{t("trainer.title")}</h2>
        <ol>{["trainer.q1", "trainer.q2", "trainer.q3"].map((k) => <li key={k}>{t(k)}</li>)}</ol>
        <p className="cq-hint">⚠️ {t("trainer.note")}</p>
        <p className="cq-hint">💓 {t("trainer.anx")}</p>
        <button className="v2btn primary" onClick={onClose}>{t("trainer.close")}</button>
      </div>
    </div>
  );
}

function Final({ text, onDone }: { text: string; onDone: (a: string[]) => void }) {
  const [v, setV] = useState(["", "", ""]);
  return (
    <div className="modal-layer">
      <div className="decision">
        <h2>{text}</h2>
        {v.map((x, i) => <textarea key={i} rows={2} maxLength={200} value={x} placeholder={`${i + 1}.`} onChange={(e) => setV((a) => a.map((y, j) => (j === i ? e.target.value : y)))} />)}
        <button className="v2btn primary" onClick={() => onDone(v)}>{t("ui.next")}</button>
      </div>
    </div>
  );
}

function ChapterCard({ st, kind, onGo }: { st: StoryState; kind: "intro" | "end"; onGo: () => void }) {
  const ch = chapter(W, st);
  const i = st.ch;
  const got = ch.beats.filter((b) => b.kind === "board").length;
  useEffect(() => { if (kind === "end") setTimeout(() => sfx.done(), 600); }, [kind]);
  const progress = kind === "intro" ? (i === 0 ? 0 : SOLVED_AFTER[i - 1]) : SOLVED_AFTER[i];
  const focus = kind === "intro" ? FOCUS[i] : -1;
  const view = kind === "intro" ? (FOCUS[i] >= 0 ? FOCUS[i] : "overview") : "overview";
  return (
    <div className="map-layer">
      <World3D progress={progress} current={focus} view={view} />
      <div className="t-vignette" />
      {kind === "end" && <div className="stars" aria-hidden>{Array.from({ length: 18 }, (_, k) => <i key={k} style={{ left: `${(k * 53) % 100}%`, animationDelay: `${(k % 6) * 0.15}s` }}>✦</i>)}</div>}
      <div className={`mission chcard glass ${kind}`}>
        <div className="bignum">{String(ch.num).padStart(2, "0")}</div>
        <div className="m-chapter">{t("ui.chapter")} {ch.num}{kind === "end" ? " · " + t("ui.chapterDone") : ` · ${t("ui.minutes")}`}</div>
        <h1>{t(ch.titleKey)}</h1>
        {kind === "intro" ? <p>{t(ch.goalKey)}</p> : <>
          <div className="got">{Array.from({ length: got }, (_, k) => <span key={k} style={{ animationDelay: `${0.3 + k * 0.15}s` }}>📌</span>)}</div>
          <p>{t("ui.discuss")}</p>
        </>}
        <button className="v2btn primary" onClick={onGo}>{kind === "intro" ? t("ui.start") : t("ui.nextChapter")}</button>
      </div>
    </div>
  );
}

function Consequences({ st, onReplay, onNext }: { st: StoryState; onReplay: () => void; onNext: () => void }) {
  const items = chapterConsequences(W, st, st.ch);
  const bad = items.filter((x) => x.tone === "bad").length;
  useEffect(() => { if (bad) navigator.vibrate?.([40, 60, 40]); }, []);
  return (
    <div className="modal-layer">
      <div className="conseq">
        <div className="m-chapter">{t("ui.chapter")} {chapter(W, st).num} · {t(chapter(W, st).titleKey)}</div>
        <h2>{t("ui.conseqTitle")}</h2>
        <div className="cq-list">
          {items.length === 0 && <p className="cq-empty">{t("ui.conseqEmpty")}</p>}
          {items.map((it, i) => (
            <div key={i} className={`cq ${it.tone}`} style={{ animationDelay: `${0.15 + i * 0.35}s` }}>
              <span className="cq-ic" aria-hidden>{it.tone === "good" ? "✓" : it.tone === "bad" ? "!" : "·"}</span>
              <p>{t(it.key)}</p>
            </div>
          ))}
        </div>
        {bad > 0 && <p className="cq-hint">{t("ui.replayHint")}</p>}
        <div className="cq-btns">
          <button className={`v2btn ${bad ? "primary" : "ghost"}`} onClick={onReplay}>↺ {t("ui.replay")}</button>
          <button className={`v2btn ${bad ? "ghost" : "primary"}`} onClick={onNext}>{t("ui.continue")} →</button>
        </div>
      </div>
    </div>
  );
}

function Dossier({ st, onAgain }: { st: StoryState; onAgain: () => void; onChapter?: (ch: number) => void; available?: number[] }) {
  const e = ending(W, st); const r = rank(W, st);
  const [tr, setTr] = useState(false);
  const tactics = Object.values(W.story.tactics ?? {});
  return (
    <div className="n-dossier">
      <div className="in">
        <div className="kick">{t("ui.dossier")}</div>
        <h1>{t(r.key)}</h1>
        <div className="end"><b>{t(e.titleKey)}</b><p>{t(e.key)}</p></div>
        <div className="kick">{t("n.dos.tactics")}</div>
        <ol>{tactics.map((k) => <li key={k}><b>{t(k)}</b><p>{t(k + ".d")}</p></li>)}</ol>
        <div className="help">{["end.help1", "end.help2", "end.help3"].map((k) => <div key={k}>{t(k)}</div>)}</div>
        <div className="row">
          <button className="v2btn ghost" onClick={() => setTr(true)}>{t("trainer.btn")}</button>
          <button className="v2btn ghost" onClick={onAgain}>{t("ui.again2")}</button>
        </div>
        {tr && <Trainer onClose={() => setTr(false)} />}
      </div>
    </div>
  );
}

/* ---------- штаб ---------- */
export default function Game() {
  useLang();
  const { s, act, reset, replay, epoch, available } = useStory();
  const [conseqDone, setConseqDone] = useState<string>("");
  if (import.meta.env.DEV) (window as unknown as { __ddkg: unknown }).__ddkg = { s, act, beat: beat(W, s) };
  const [revealed, setRevealed] = useState(true);
  const [tab, setTab] = useState<"phone" | "board" | "partner">("phone");
  const [intro, setIntro] = useState<number>(() => Number(sessionStorage.getItem("ddkg.v2.intro") ?? -1));
  const [pulse, setPulse] = useState(false);
  const b = beat(W, s);
  const ready = revealed;
  const showIntro = !s.done && intro < s.ch; // заголовок главы — чёрный экран, одна строка
  const task = b?.kind === "task" ? b : undefined;
  const schemeMode = b?.kind === "scheme";
  useEffect(() => { if (schemeMode) setTab("board"); else if (task) setTab("phone"); }, [schemeMode, !!task]);
  const seeIntro = () => { setIntro(s.ch); sessionStorage.setItem("ddkg.v2.intro", String(s.ch)); };
  const boardPulse = () => { setPulse(true); setTimeout(() => setPulse(false), 700); };
  // Подсказка при застревании: 40 с без прогресса → намёк, ещё 50 с → направление
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    if (!task || !ready) return;
    setNudge(false);
    const a = setTimeout(() => { setNudge(true); if (s.hintLevel < 1) act({ type: "hint" }); }, 40000);
    const b2 = setTimeout(() => { if (s.hintLevel < 2) act({ type: "hint" }); }, 90000);
    return () => { clearTimeout(a); clearTimeout(b2); };
  }, [s.ch, s.pc, ready, s.marked.length, s.opened.length]);
  const [muted, setMuted] = useState(sfx.muted);
  // Тревога: нарастает на сообщениях давления, держится, пока Нурс решает, и стихает после выбора
  const [anx, setAnx] = useState(0);
  const deciding = b?.kind === "choice" || b?.kind === "call";
  useEffect(() => { if (anx && !deciding && b?.kind !== "msg") { const h = setTimeout(() => setAnx(0), 1500); return () => clearTimeout(h); } }, [s.ch, s.pc]);
  const [paused, setPaused] = useState(false);
  useEffect(() => { sound.anxiety(muted || paused ? 0 : anx); }, [anx, muted, paused]);
  useEffect(() => () => sound.anxiety(0), []);
  // Ожидание: игрок посмотрел, что нужно, — ещё немного тишины; не посмотрел — история идёт сама
  const waitMet = b?.kind === "wait" && check(W, s, b.until);
  useEffect(() => {
    if (b?.kind !== "wait" || !revealed) return; // ждём с момента, когда сообщение уже на экране
    const h = setTimeout(() => act({ type: "timeout" }), waitMet ? 2500 : b.ms);
    return () => clearTimeout(h);
  }, [s.ch, s.pc, waitMet, revealed]);
  useEffect(() => { if (b?.kind === "end" && !s.done) { const h = setTimeout(() => act({ type: "next" }), 50); return () => clearTimeout(h); } }, [s.ch, s.pc]);
  // Глюк: экран телефона срывается, звук заедает
  const [glitch, setGlitch] = useState(0);
  const onGlitch = (l: number) => { setGlitch(0); requestAnimationFrame(() => setGlitch(l)); if (!muted && !paused) sound.glitch(l); navigator.vibrate?.(l > 1 ? [12, 30, 12, 30, 40] : [12, 30, 12]); };
  useEffect(() => { if (!glitch) return; const h = setTimeout(() => setGlitch(0), [0, 420, 680, 1000][glitch]); return () => clearTimeout(h); }, [glitch]);
  const pov = !s.done && s.vars.pov === 1;
  useEffect(() => { sound.hum(pov && !muted && !paused); if (pov) setTab("phone"); }, [pov, muted, paused]);
  const warmth = pov ? warmthOf(s.msgs.filter((m) => m.tid && !m.me).length) : 0;
  useEffect(() => () => sound.hum(false), []);

  let overlay: React.ReactNode = null;
  const doReplay = (ch: number) => { replay(ch); setIntro(ch - 1); setConseqDone(""); };
  if (s.done) overlay = <Dossier st={s} available={available()} onChapter={doReplay} onAgain={() => { reset(); setIntro(-1); setConseqDone(""); navigate("/"); }} />;
  else if (showIntro) { const c = chapter(W, s); const last = s.ch === W.story.chapters.length - 1; overlay = <Line key={`t${s.ch}`} kicker={last ? t("n.final") : `${t("ui.chapter")} ${c.num}`} text={t(c.titleKey)} silence={400} onNext={seeIntro} />; }
  else if (b && ready) {
    if (b.kind === "line") overlay = <Line key={`${s.ch}.${s.pc}`} text={t(b.key)} silence={b.silence} onNext={() => act({ type: "next" })} />;
    else if (b.kind === "outcall") overlay = <OutCall key={`${s.ch}.${s.pc}`} to={b.to} onDone={() => act({ type: "next" })} />;
    else if (b.kind === "writeNurs") overlay = <WriteNurs onDone={() => act({ type: "next" })} />;
    else if (b.kind === "names") overlay = <Names onDone={() => act({ type: "next" })} />;
    else if (b.kind === "choice" && b.ui === "note") overlay = <NoteSheet b={b} onPick={(id) => act({ type: "choose", option: id })} />;
    else if (b.kind === "timurPhone") overlay = <TimurPhone onDone={() => act({ type: "next" })} />;
    else if (b.kind === "say") overlay = <Dialogue key={`${s.ch}.${s.pc}`} who={b.who} mood={b.mood} text={t(b.key)} onNext={() => act({ type: "next" })} />;
    else if (b.kind === "board") overlay = <Dialogue key={`${s.ch}.${s.pc}`} who={b.who} mood="think" text={t(b.key)} flag={b.flag} onNext={() => { act({ type: "next" }); boardPulse(); sfx.pin(); }} />;
    else if (b.kind === "pov") overlay = <PovCard text={t(b.key)} onGo={() => { sfx.choose(); act({ type: "next" }); }} />;
    else if (b.kind === "rewind") overlay = <Rewind key={`${epoch}.${s.ch}`} st={s} onDone={() => act({ type: "next" })} />;
    else if (b.kind === "choice" && b.pov && s.vars.locked) overlay = null; // сначала разблокируй телефон
    else if (b.kind === "choice" && b.pov) overlay = <Reply st={s} b={b} onPick={(id) => act({ type: "choose", option: id })} />;
    else if (b.kind === "choice") overlay = <Choice b={b} onPick={(id) => act({ type: "choose", option: id })} />;
    else if (b.kind === "call") overlay = <Call st={s} b={b} onPick={(id) => act({ type: "choose", option: id })} />;
    else if (b.kind === "final") overlay = <Final text={t(b.key)} onDone={(a) => act({ type: "final", actions: a })} />;
    else if (b.kind === "end") overlay = null;
  }
  const focus = task && ready ? task.focus : [];
  return (
    <div className={`v2 night hq tab-${tab}${pov ? " pov" : ""}${anx ? ` anx anx-${anx}` : ""}${glitch ? ` glitch glitch-${glitch}` : ""}`} style={{ ["--warmth" as string]: warmth }}>
      <div className="hq-bg" />
      {!isMobile() && <World3D night progress={0} current={-1} view="overview" warmth={warmth} className="n-world" />}
      <NightFx dark={!!s.vars.locked} />
      <div className="n-glitch-l" aria-hidden />
      <header className="hq-top">
        <button className="mute" aria-label="sound" onClick={() => { sfx.toggle(); setMuted(sfx.muted); }}>{muted ? "🔇" : "🔊"}</button>

        <button className="n-hard" onClick={() => setPaused(true)}>{t("pause.btn")}</button>
        {schemeMode && <div className="goal-top">{t((b as Extract<Beat, { kind: "scheme" }>).key)}</div>}
      </header>
      <Partner st={s} nudge={nudge} onHint={() => act({ type: "hint" })} />
      <main className="hq-center">
        <PhoneV2 key={epoch} st={s} follow={b?.kind === "choice" && b.pov && !s.vars.locked && revealed ? b.chat : undefined} act={act} focus={focus} goalKey={task && ready ? task.key : undefined} onRevealDone={setRevealed} onNewEvidence={() => { boardPulse(); sfx.found(); }} onGlitch={onGlitch} onAnx={(l) => setAnx((x) => Math.max(x, l))} />
        {task && ready && <div className="goal-strip"><span>🎯 {t(task.key)}</span>{s.hintLevel > 0 && <em>💡 {t(task.hints[s.hintLevel - 1])}</em>}{s.hintLevel < 3 && <button onClick={() => act({ type: "hint" })}>💡</button>}</div>}
      </main>
      <div className={`board-wrap${pulse ? " pulse" : ""}`}><Board st={s} schemeMode={schemeMode} onScheme={(v) => act({ type: "scheme", value: v })} /></div>
      <nav className="hq-tabs">
        {(["phone", "board", "partner"] as const).map((k) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{{ phone: "📱", board: "📌", partner: "💡" }[k]} {t(`ui.${k}`)}{k === "board" && s.board.length ? ` ${s.board.length}` : ""}</button>)}
      </nav>
      {overlay}
      {paused && <Pause onBack={() => setPaused(false)} />}
    </div>
  );
}
