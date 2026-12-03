import { useEffect, useRef, useState } from "react";
import { getLang, t, useLang } from "../i18n/i18n";
import { navigate } from "../nav";
import { asset } from "../asset";
import { sfx, sound } from "../sound";
import { audioCandidates, cueAt, INTRO, introDuration, setHeard } from "./introTimeline";
import "./v2.css";

type Phase = "gate" | "voice" | "note" | "notif";
const done = () => navigate("/prologue");

export default function Intro() {
  useLang();
  const [phase, setPhase] = useState<Phase>("gate");
  const [ms, setMs] = useState(0);
  const [muted, setMuted] = useState(sfx.muted);
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioMs = useRef<number | null>(null);

  // Голос: пробуем файл языка, потом запасной; если нет ни одного — идут только субтитры по тому же таймингу.
  const start = () => {
    setPhase("voice");
    const tries = audioCandidates(getLang());
    const load = (i: number) => {
      if (i >= tries.length) { audio.current = null; return; }
      const a = new Audio(asset(tries[i])); a.preload = "auto"; a.muted = sfx.muted;
      a.onerror = () => load(i + 1);
      a.onloadedmetadata = () => { audioMs.current = a.duration * 1000; };
      audio.current = a;
    };
    load(0);
  };
  useEffect(() => {
    if (phase !== "voice") return;
    const t0 = performance.now();
    let played = false;
    const h = setInterval(() => {
      const a = audio.current;
      let e = performance.now() - t0;
      if (a && !played && e >= INTRO.silenceMs) { played = true; a.play().catch(() => { audio.current = null; }); }
      if (a && played && !a.paused && a.currentTime > 0) e = INTRO.silenceMs + a.currentTime * 1000;
      setMs(e);
      if (e >= introDuration(audioMs.current) || (a && played && a.ended)) { clearInterval(h); setTimeout(() => setPhase("note"), 1000); }
    }, 120);
    return () => { clearInterval(h); };
  }, [phase]);
  useEffect(() => () => { audio.current?.pause(); }, []);
  useEffect(() => { if (phase === "note") audio.current?.pause(); if (phase === "notif") { sound.notify(); navigator.vibrate?.(25); } }, [phase]);

  const toggle = () => { sfx.toggle(); setMuted(sfx.muted); if (audio.current) audio.current.muted = sfx.muted; };
  const cue = phase === "voice" ? cueAt(INTRO.cues, ms) : null;
  const fade = phase === "voice" ? Math.min(1, Math.max(0, (ms - INTRO.silenceMs) / (INTRO.durationMs * 0.6))) : 1;
  const pick = (v: number) => { setHeard(v); setPhase("notif"); };

  return (
    <div className="v2 intro">
      {phase === "gate" ? (
        <div className="in-gate">
          <button className="v2btn primary" onClick={start}>▶ {t("intro.start")}</button>
          <p>{t("intro.hint")}</p>
        </div>
      ) : (
        <div className="in-phone" style={{ opacity: 0.15 + fade * 0.85 }} aria-hidden={phase === "voice"}>
          <div className="in-status"><b>23:47</b></div>
          {phase !== "note" ? (
            <div className="in-chats">
              <div className="in-chat"><i className="av papa">{t("char.papa").slice(0, 1)}</i><div><b>{t("char.papa")}</b><span>✓ {t("c2.p.me3")}</span></div><em>{t("intro.unread")}</em></div>
              <div className="in-chat"><i className="av cls">9</i><div><b>{t("chat.class")}</b><span>✓✓ {t("c2.p.me4")}</span></div></div>
              <div className="in-chat"><i className="av mama">{t("char.mama").slice(0, 1)}</i><div><b>{t("char.mama")}</b><span>…</span></div></div>
            </div>
          ) : (
            <div className="in-note">
              <small>{t("intro.note.title")}</small>
              <h2>{t("intro.note.q")}</h2>
              <p className="muted">{t("intro.note.hint")}</p>
              <div className="in-opts">{[1, 2, 3, 0].map((v) => <button key={v} onClick={() => pick(v)}>{t(`intro.note.h${v}`)}</button>)}</div>
            </div>
          )}
          {phase === "notif" && (
            <button className="in-notif" onClick={done}><i className="av timur">{t("char.timur").slice(0, 1)}</i><div><b>{t("char.timur")}</b><span>{t("intro.notif")}</span></div></button>
          )}
        </div>
      )}
      {cue && <p className="in-sub" aria-live="polite">{t(cue)}</p>}
      <p className="in-credit">{t("intro.credit")}</p>
      <div className="in-ctl">
        <button onClick={toggle}>{muted ? "🔇 " + t("intro.mute") : "🔊 " + t("intro.sound")}</button>
        <button onClick={done}>{phase === "notif" ? t("intro.continue") : t("ui.skip")} ›</button>
      </div>
    </div>
  );
}
