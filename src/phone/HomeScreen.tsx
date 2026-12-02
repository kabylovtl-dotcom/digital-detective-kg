import { useState } from "react";
import { t } from "../i18n/i18n";
import { clockLabel } from "../engine/engine";
import { evalCondition } from "../engine/conditions";
import { grad, useGame, type AppId } from "./ctx";
import { AppGlyph, Search } from "./icons";

type Ic = { id: AppId | string; bg: string; glyph?: React.ReactNode; decor?: boolean };
const svg = (d: React.ReactNode) => <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden fill="none">{d}</svg>;
// Декоративные приложения — чтобы экран выглядел как настоящий (не открываются)
const DECOR: Record<string, Ic> = {
  photos: { id: "photos", bg: "#fff,#fff", decor: true, glyph: svg(<>{["#FF9500", "#FFCC00", "#34C759", "#5AC8FA", "#007AFF", "#AF52DE", "#FF2D55", "#FF3B30"].map((c, i) => <ellipse key={i} cx="12" cy="7" rx="2.6" ry="4.6" fill={c} opacity=".85" transform={`rotate(${i * 45} 12 12)`} />)}</>) },
  camera: { id: "camera", bg: "#D9D9DE,#9A9AA2", decor: true, glyph: svg(<><rect x="3" y="7" width="18" height="12" rx="3" fill="#2C2C2E" /><circle cx="12" cy="13" r="3.6" fill="#48484A" stroke="#8E8E93" /><rect x="9" y="5" width="6" height="2" rx="1" fill="#2C2C2E" /></>) },
  clock: { id: "clock", bg: "#1C1C1E,#000", decor: true, glyph: svg(<><circle cx="12" cy="12" r="9" fill="#fff" /><path d="M12 6v6l4 2" stroke="#000" strokeWidth="1.6" strokeLinecap="round" /><path d="M12 12 9 16" stroke="#FF9500" strokeWidth="1" /></>) },
  maps: { id: "maps", bg: "#E8F3E3,#C8E6C0", decor: true, glyph: svg(<><path d="M2 16 22 8" stroke="#F8D54B" strokeWidth="3" /><path d="M8 2v20" stroke="#fff" strokeWidth="2.5" /><circle cx="15" cy="10" r="3" fill="#007AFF" stroke="#fff" strokeWidth="1.5" /></>) },
  music: { id: "music", bg: "#FF5E6D,#FA233B", decor: true, glyph: svg(<path d="M9 17V6l10-2v11" stroke="#fff" strokeWidth="2" strokeLinecap="round" />) },
  calc: { id: "calc", bg: "#333336,#1C1C1E", decor: true, glyph: svg(<>{[0, 1, 2].map((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={6 + c * 6} cy={6 + r * 6} r="2.2" fill={c === 2 ? "#FF9F0A" : "#A5A5A5"} />))}</>) },
};
const GAME: Ic[] = [
  { id: "lenta", bg: "#FEDA75,#D62976" }, { id: "search", bg: "#4CD964,#0E9A6F" }, { id: "notes", bg: "#FFE680,#FFCC00" }, { id: "circle", bg: "#5AC8FA,#5856D6" },
];

export function HomeScreen() {
  const { c, s, go, unread, fx } = useGame();
  const [bounce, setBounce] = useState<string | null>(null);
  const sozUnread = c.chats.filter((ch) => !ch.hidden || !evalCondition(c, s, ch.hidden)).reduce((a, ch) => a + unread(ch.id), 0);
  const Icon = ({ ic, label = true, glyphApp }: { ic: Ic; label?: boolean; glyphApp?: string }) => (
    <button className={`appicon${ic.decor ? "" : fx(`app:${ic.id}`)}${bounce === ic.id ? " bounce" : ""}`} aria-label={t(`app.${ic.id}`)}
      onClick={(e) => {
        if (ic.decor) { setBounce(ic.id); setTimeout(() => setBounce(null), 400); return; }
        const scr = (e.currentTarget as HTMLElement).closest(".screen") as HTMLElement | null;
        const r = (e.currentTarget.querySelector(".ic") as HTMLElement).getBoundingClientRect(); const sr = scr?.getBoundingClientRect();
        if (scr && sr) { const k = sr.width / scr.offsetWidth || 1; scr.style.setProperty("--ox", `${(r.left + r.width / 2 - sr.left) / k}px`); scr.style.setProperty("--oy", `${(r.top + r.height / 2 - sr.top) / k}px`); }
        go({ app: ic.id as AppId });
      }}>
      <span className="ic" style={{ background: grad(ic.bg) }}>{ic.glyph ?? <AppGlyph app={glyphApp ?? ic.id} />}</span>
      {label && <span className="lbl">{t(`app.${ic.id}`)}</span>}
      {ic.id === "soz" && sozUnread > 0 && <span className="badge">{sozUnread}</span>}
    </button>
  );
  const time = clockLabel(c, s);
  return (
    <div className="wallpaper" style={{ height: "100%", position: "relative" }}>
      <div className="home">
        <div className="widget2 weather" aria-hidden>
          <div><div className="t">{t("home.city")} ➤</div><div className="big">−4°</div></div>
          <div><div style={{ fontSize: 22 }}>🌙</div><small>{t("home.clear")}</small><br /><small>{t("home.hilo")}</small></div>
        </div>
        <div className="widget2 cal" aria-hidden>
          <div><div className="wd">{t("home.weekday")}</div><div className="big" style={{ fontWeight: 400 }}>2</div></div>
          <div className="ev">{t("home.event")}<br /><small style={{ color: "#8E8E93", fontWeight: 400 }}>{t("home.eventTime")}</small></div>
        </div>
        <Icon ic={DECOR.photos} /><Icon ic={DECOR.camera} /><Icon ic={DECOR.clock} /><Icon ic={DECOR.maps} />
        {GAME.map((g) => <Icon key={g.id} ic={g} />)}
        <Icon ic={DECOR.music} /><Icon ic={DECOR.calc} /><Icon ic={{ id: "settings", bg: "#AEAEB2,#7C7C80" }} /><Icon ic={{ id: "contacts", bg: "#D1D1D6,#A2A2A7" }} />
      </div>
      <div className="dots"><button className="searchpill" style={{ margin: 0, padding: "5px 12px", fontSize: 13, minHeight: 0 }} onClick={() => go({ app: "search" })}><Search size={12} /> {t("search.short")}</button></div>
      <div className="dockbar">
        <Icon label={false} ic={{ id: "contacts", bg: "#5BF675,#2BC04A" }} glyphApp="phone" />
        <Icon label={false} ic={{ id: "browser", bg: "#fff,#E5F1FF", glyph: <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9.5" fill="url(#sg)" /><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1BC8FF" /><stop offset="1" stopColor="#1A6BFF" /></linearGradient></defs><path d="m16.5 7.5-3 6-6 3 3-6 6-3Z" fill="#fff" /><path d="m16.5 7.5-6 3 3 3 3-6Z" fill="#FF3B30" /></svg> }} />
        <Icon label={false} ic={{ id: "soz", bg: "#5DD6FF,#1A8CFF" }} />
        <Icon label={false} ic={DECOR.music} />
      </div>
    </div>
  );
}
