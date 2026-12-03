import { useEffect, useRef, useState } from "react";
import { t } from "../../i18n/i18n";
import { sound } from "../../sound";
import type { Beat } from "../story/types";

/** Исходящий звонок: три гудка — и сброс. Никто не взял. */
export function OutCall({ to, onDone }: { to: string; onDone: () => void }) {
  const [phase, setPhase] = useState<"ring" | "declined">("ring");
  const [sec, setSec] = useState(0);
  const done = useRef(false);
  const finish = () => { if (done.current) return; done.current = true; onDone(); };
  useEffect(() => {
    const hs = [0, 2600, 5200].map((at) => window.setTimeout(() => sound.ringback(), at));
    const tick = window.setInterval(() => setSec((x) => x + 1), 1000);
    const dec = window.setTimeout(() => { setPhase("declined"); navigator.vibrate?.(40); sound.busy(); }, 7400);
    const out = window.setTimeout(finish, 9200);
    return () => { hs.forEach(clearTimeout); clearInterval(tick); clearTimeout(dec); clearTimeout(out); sound.ringback(false); };
  }, []);
  const name = t(`char.${to}`);
  return (
    <div className="n-call">
      <div className="n-call-av" aria-hidden>{name.slice(0, 1)}</div>
      <h2>{name}</h2>
      <div className={`n-call-st${phase === "declined" ? " off" : ""}`}>{phase === "ring" ? `${t("n.call.calling")} 0:0${Math.min(9, sec)}` : t("n.call.declined")}</div>
      <button className="n-call-end" aria-label={t("n.call.end")} onClick={finish}>✕</button>
      <small>{t("n.call.end")}</small>
    </div>
  );
}

/** Заметки: Нурс пишет сам себе. Один из вариантов — промолчать. */
export function NoteSheet({ b, onPick }: { b: Extract<Beat, { kind: "choice" }>; onPick: (id: string) => void }) {
  return (
    <div className="n-note">
      <div className="n-note-pad">
        <div className="n-note-h">{t("intro.note.title")}</div>
        <h2>{t(b.key)}</h2>
        <div className="n-note-opts">{b.options.map((o) => (
          <button key={o.id} onClick={() => { navigator.vibrate?.(10); onPick(o.id); }}>{t(o.key)}</button>
        ))}</div>
        <small>{t("intro.note.hint")}</small>
      </div>
    </div>
  );
}

/** «Напиши Нурсу»: текст живёт только в этом компоненте и исчезает вместе с ним. Никуда не уходит, нигде не хранится. */
export function WriteNurs({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"edit" | "sent" | "read" | "typing" | "gone">("edit");
  useEffect(() => {
    if (phase === "edit" || phase === "gone") return;
    const next = { sent: "read", read: "typing", typing: "gone" } as const;
    const h = setTimeout(() => setPhase(next[phase]), { sent: 900, read: 1100, typing: 2600 }[phase]);
    return () => clearTimeout(h);
  }, [phase]);
  const send = () => { if (!text.trim()) return; sound.notify(); setPhase("sent"); };
  return (
    <div className="n-wn">
      <div className="n-wn-phone">
        <div className="n-wn-top"><b>{t("n.wn.title")}</b><small>{phase === "typing" ? t("soz.typing") : "00:13"}</small></div>
        <div className="n-wn-body">
          {phase !== "edit" && <div className={`n-wn-b${phase === "gone" ? " fade" : ""}`}>{text}<i>{phase === "sent" ? "✓" : "✓✓"}</i></div>}
          {phase === "typing" && <div className="n-wn-typing" aria-label={t("soz.typing")}><i /><i /><i /></div>}
        </div>
        {phase === "edit" && <div className="n-wn-in">
          <textarea rows={3} maxLength={300} value={text} autoFocus placeholder={t("n.wn.ph")} onChange={(e) => setText(e.target.value)} autoComplete="off" />
          <button className="v2btn solid" disabled={!text.trim()} onClick={send}>{t("n.wn.send")}</button>
        </div>}
      </div>
      {phase === "edit" && <button className="v2btn q" onClick={onDone}>{t("n.wn.skip")}</button>}
      {phase === "gone" && <><p className="n-wn-note">{t("n.wn.note")}</p><button className="v2btn q" onClick={onDone}>{t("ui.next")}</button></>}
    </div>
  );
}

/** «Кому ты напишешь в 23:47?» — имена только на экране. Можно не вписывать никого. */
export function Names({ onDone }: { onDone: () => void }) {
  const [v, setV] = useState(["", "", ""]);
  return (
    <div className="n-names">
      <h2>{t("n.nm.title")}</h2>
      <p>{t("n.nm.sub")}</p>
      {v.map((x, i) => (
        <label key={i} className="n-names-row"><span aria-hidden>23:47</span>
          <input value={x} maxLength={40} placeholder={t("n.nm.ph")} autoComplete="off" onChange={(e) => setV((a) => a.map((y, j) => (j === i ? e.target.value : y)))} />
        </label>
      ))}
      <button className="v2btn q" onClick={onDone}>{t("n.nm.done")}</button>
    </div>
  );
}
