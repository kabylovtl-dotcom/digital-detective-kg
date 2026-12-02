import { useEffect, useState } from "react";
import { t } from "../i18n/i18n";
import { charAvatar, charName, useGame } from "./ctx";
import { Avatar } from "./Avatar";
import { Phone } from "./icons";
import { sound } from "../sound";

/** Полноэкранный входящий звонок iOS. Ответ — субтитры разговора и выбор реплики. */
export function CallScreen({ onClose }: { onClose: () => void }) {
  const { c, s, dispatch, visible, sound: snd } = useGame();
  const ringing = !!s.vars.call_mama;
  const [sec, setSec] = useState(0);
  useEffect(() => { if (ringing) { navigator.vibrate?.([400, 200, 400, 200, 400]); if (snd) sound.notify(); const r = setInterval(() => { if (snd) sound.notify(); navigator.vibrate?.([400, 200, 400]); }, 2200); return () => clearInterval(r); } const h = setInterval(() => setSec((x) => x + 1), 1000); return () => clearInterval(h); }, [ringing]);
  const lines = visible("call");
  const node = c.nodes.find((n) => n.id === s.pending.call);
  const allShown = lines.length === s.messages.filter((m) => m.chat === "call").length;
  return (
    <div className="call" role="dialog" aria-label={t(charName(c, "mama"))}>
      <Avatar name={t(charName(c, "mama"))} colors={charAvatar(c, "mama")} />
      <h2>{t(charName(c, "mama"))}</h2>
      <div className="sub">{ringing ? t("call.incoming") : `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`}</div>
      {!ringing && <div className="subs">{lines.map((m) => <p key={m.seq}>{m.me ? "— " : ""}{t(m.textKey ?? "")}</p>)}</div>}
      {!ringing && node && allShown && <div className="opts">{node.choices!.map((ch) => <button key={ch.id} onClick={() => dispatch({ type: "choose", nodeId: node.id, choiceId: ch.id })}>{t(ch.textKey)}</button>)}</div>}
      {ringing ? (
        <div className="btns">
          <div className="rb"><button className="dec" onClick={() => { dispatch({ type: "act", id: "a_call_decline" }); onClose(); }} aria-label={t("call.decline")}><Phone down /></button>{t("call.decline")}</div>
          <div className="rb"><button className="acc" onClick={() => dispatch({ type: "act", id: "a_call_accept" })} aria-label={t("call.accept")}><Phone /></button>{t("call.accept")}</div>
        </div>
      ) : (
        <div className="btns" style={{ justifyContent: "center" }}>
          <div className="rb"><button className="dec" onClick={onClose} aria-label={t("call.end")}><Phone down /></button>{t("call.end")}</div>
        </div>
      )}
    </div>
  );
}
