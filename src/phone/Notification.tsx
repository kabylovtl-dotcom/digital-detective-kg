import { useRef, useState } from "react";
import { t } from "../i18n/i18n";
import { charName, grad, useGame } from "./ctx";
import { AppGlyph } from "./icons";
import { rubber, useDrag } from "./gestures";
import type { Msg } from "../engine/types";

export function NotifCard({ m, onClick }: { m: Msg; onClick: () => void }) {
  const { c } = useGame();
  const chat = c.chats.find((x) => x.id === m.chat);
  const text = m.voice ? `🎤 ${t("soz.voice")}` : m.parts ? m.parts.map((p) => t(p.textKey)).join(" ") : t(m.textKey ?? "");
  const title = m.system ? t(chat?.titleKey ?? "") : chat?.group ? `${t(chat.titleKey)}` : t(charName(c, m.from));
  const body = chat?.group && !m.system ? `${t(charName(c, m.from))}: ${text}` : text;
  return (
    <button className="ncard" onClick={onClick}>
      <span className="aic" style={{ background: grad("#2FB8FF,#3A6BFF") }}><AppGlyph app="soz" /></span>
      <span className="bd"><span className="hd"><b>{title}</b><time>{t("notif.now")}</time></span><span>{body}</span></span>
    </button>
  );
}

/** Баннер: тап — открыть чат, смахнуть вверх или вбок — убрать. */
export function Notification({ m, onClose }: { m: Msg; onClose: () => void }) {
  const { go } = useGame();
  const el = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const set = (x: number, y: number, anim = false) => { const e = el.current; if (!e) return; e.style.transition = anim ? "transform .35s cubic-bezier(.2,.9,.3,1), opacity .35s" : "none"; e.style.transform = `translate(${x}px, ${y}px)`; e.style.opacity = String(1 - Math.min(1, Math.abs(x) / 300)); };
  const g = useDrag({
    axis: "both",
    onMove: (dx, dy) => set(Math.abs(dx) > Math.abs(dy) ? dx : 0, dy < 0 ? dy : rubber(dy)),
    onEnd: (dx, dy, vx, vy) => {
      const side = Math.abs(dx) > Math.abs(dy);
      if ((!side && (dy < -30 || vy < -0.4)) || (side && (Math.abs(dx) > 90 || Math.abs(vx) > 0.6))) {
        setGone(true); set(side ? Math.sign(dx) * 460 : 0, side ? 0 : -220, true); navigator.vibrate?.(8); setTimeout(onClose, 300);
      } else set(0, 0, true);
    },
  });
  return (
    <div ref={el} className={`notif${gone ? " gone" : ""}`} role="status" {...g} style={{ touchAction: "none" }}>
      <NotifCard m={m} onClick={() => { go({ app: "soz", arg: m.chat }); onClose(); }} />
      <i className="grabber" aria-hidden />
    </div>
  );
}
