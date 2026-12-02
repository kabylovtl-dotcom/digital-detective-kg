import { useEffect, useMemo, useState, type ReactNode } from "react";
import { detectDevice } from "./device";
import { useDrag } from "./gestures";
import { useRef } from "react";
import "./phone-fit.css";
import "./liquid-glass.css";
import { t } from "../i18n/i18n";
import { battery, clockLabel } from "../engine/engine";
import { useGame } from "./ctx";
import { Battery, Search, Signal, Wifi } from "./icons";
import type { Objective } from "../engine/types";

export function PhoneShell({ children, shake, net, objective, onIsland, onHome, inCall, light, embedded, onBack }: { onBack?: () => void; embedded?: boolean; light?: boolean; children: ReactNode; shake: boolean; net: boolean | null; objective?: Objective; onIsland: () => void; onHome: () => void; inCall: boolean }) {
  const { c, s } = useGame();
  const b = battery(c, s);
  const dev = useMemo(detectDevice, []);
  const scr = useRef<HTMLDivElement>(null);
  const topApp = () => { const list = scr.current?.querySelectorAll<HTMLElement>(":scope > .app"); return list && list.length ? list[list.length - 1] : null; };
  const scale = () => { const e = scr.current; return e ? e.getBoundingClientRect().width / e.offsetWidth || 1 : 1; };
  const style = (e: HTMLElement | null, tr: string, anim: boolean, extra = "") => { if (!e) return; e.style.transition = anim ? "transform .32s cubic-bezier(.2,.9,.3,1), box-shadow .32s, border-radius .32s" : "none"; e.style.transform = tr; if (extra) e.style.boxShadow = extra; };
  // Свайп от левого края — «назад», как в iOS
  const back = useDrag({
    axis: "x",
    startIf: (e) => { const r = scr.current?.getBoundingClientRect(); return !!onBack && !!r && e.clientX - r.left < 26 * scale() && !!topApp(); },
    onMove: (dx) => style(topApp(), `translateX(${Math.max(0, dx / scale())}px)`, false, "-12px 0 30px rgba(0,0,0,.25)"),
    onEnd: (dx, _dy, vx) => {
      const a = topApp(); const w = scr.current?.offsetWidth ?? 400;
      if (dx / scale() > w * 0.3 || vx > 0.5) { style(a, `translateX(${w}px)`, true); navigator.vibrate?.(6); setTimeout(() => onBack?.(), 240); }
      else style(a, "translateX(0)", true, "none");
    },
  });
  // Свайп вверх по полоске — домой (приложение уменьшается к центру)
  const home = useDrag({
    axis: "y",
    onMove: (_dx, dy) => { const up = Math.max(0, -dy / scale()); const k = Math.max(0.55, 1 - up / 600); style(topApp(), `translateY(${-up * 0.6}px) scale(${k})`, false); const a = topApp(); if (a) a.style.borderRadius = `${Math.min(46, up / 3)}px`; },
    onEnd: (_dx, dy, _vx, vy) => { const a = topApp(); if (-dy / scale() > 60 || vy < -0.5) { style(a, "translateY(-30%) scale(.3)", true); if (a) a.style.opacity = "0"; navigator.vibrate?.(6); setTimeout(onHome, 200); } else { style(a, "none", true); if (a) a.style.borderRadius = ""; } },
  });
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!objective) return; setOpen(true); navigator.vibrate?.([20, 40, 20]); const h = setTimeout(() => setOpen(false), 4500); return () => clearTimeout(h); }, [objective?.id]);
  const tap = () => { if (!open) { setOpen(true); setTimeout(() => setOpen(false), 4000); } onIsland(); };
  return (
    <div className={`room${embedded ? " embedded" : ""}`}>
      <div className={`phone os-${dev.os} notch-${dev.notch}${shake ? " shake" : ""}${light ? " light-ui" : ""}`} data-model={dev.model}>
        <div className="screen" ref={scr} {...back} style={{ touchAction: "pan-y" }}>{children}</div>
        <div className="statusbar">
          <span>{clockLabel(c, s)}</span>
          <span className="icons">
            {net === false && <span className="netdot off" aria-label={t("net.dot")} />}
            <Signal /><Wifi /><Battery level={b} low={b <= 20} />
          </span>
        </div>
        {dev.notch === "punch" && <span className="punch" aria-hidden />}
        <button key={objective?.id ?? "none"} className={`island${dev.notch === "punch" || dev.notch === "none" ? " no-island" : ""}${dev.notch === "notch" ? " notch-mode" : ""}${objective ? (open ? " live pulse" : " mini") : ""}`} onClick={tap} aria-live="polite" aria-label={objective ? t(objective.textKey) : ""}>
          {inCall && !objective && <span className="call-ind" />}
          <span className="ic"><Search size={18} /></span>{objective && !open && <span className="mini-dot" />}
          <span className="tx"><small>{t("obj.label")}</small>{objective ? t(objective.textKey) : ""}</span>
        </button>
        <button className="homebar" onClick={onHome} aria-label={t("nav.home")} {...home} style={{ touchAction: "none" }} />
        <div className="homezone" {...home} aria-hidden />
      </div>
    </div>
  );
}
