import { useRef } from "react";
import { getLang, t } from "../i18n/i18n";
import { clockLabel } from "../engine/engine";
import { useGame } from "./ctx";
import { Cam, Flash, Lock } from "./icons";
import { NotifCard } from "./Notification";
import type { Msg } from "../engine/types";

export function LockScreen({ out, onUnlock, notes }: { out: boolean; onUnlock: (chat?: string) => void; notes: Msg[] }) {
  const { c, s } = useGame();
  const y0 = useRef<number | null>(null);
  const date = new Date(2026, 11, 2).toLocaleDateString(getLang() === "ky" ? "ky-KG" : "ru-RU", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className={`lock${out ? " out" : ""}`} onPointerDown={(e) => (y0.current = e.clientY)} onPointerUp={(e) => { if (y0.current !== null && y0.current - e.clientY > 40) onUnlock(); y0.current = null; }}>
      <span className="lk"><Lock /></span>
      <div className="date">{date}</div>
      <div className="time">{clockLabel(c, s)}</div>
      <div className="stack-n">
        {notes.slice(-4).reverse().map((m) => <NotifCard key={m.seq} m={m} onClick={() => onUnlock(m.chat)} />)}
      </div>
      <div className="hint">{t("lock.hint")}</div>
      <div className="bottom"><span className="round"><Flash /></span><button className="round" onClick={() => onUnlock()} aria-label={t("lock.hint")}><Cam /></button></div>
    </div>
  );
}
