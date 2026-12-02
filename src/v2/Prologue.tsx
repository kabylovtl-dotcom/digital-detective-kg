import { useEffect, useState } from "react";
import T from "../content/v2/prologue.ru.json";
import { navigate } from "../nav";
import { Hero, type HeroMood } from "./Hero";
import { World3D } from "./world/World3D";
import { sfx } from "../sound";
import "./v2.css";

const t = (k: string) => (T as Record<string, string>)[k] ?? k;
type Line = { who: "akylai" | "aktan" | "nurs"; mood: HeroMood; key: string; tags?: boolean };
const SCRIPT: Line[] = [
  { who: "akylai", mood: "happy", key: "pro.1" },
  { who: "aktan", mood: "proud", key: "pro.2" },
  { who: "akylai", mood: "serious", key: "pro.3" },
  { who: "nurs", mood: "neutral", key: "pro.msg" },
  { who: "aktan", mood: "alert", key: "pro.4" },
  { who: "akylai", mood: "think", key: "pro.5" },
  { who: "aktan", mood: "happy", key: "pro.6" },
  { who: "aktan", mood: "think", key: "pro.free" },
  { who: "akylai", mood: "proud", key: "pro.7", tags: true },
];
const go = () => { sessionStorage.removeItem("ddkg.v2"); sessionStorage.removeItem("ddkg.v2.intro"); navigate("/game"); };

function useTypewriter(text: string) {
  const [n, setN] = useState(0);
  useEffect(() => { setN(0); const h = setInterval(() => setN((x) => { if (x >= text.length) return x; if (x % 4 === 0) sfx.tick(); return x + 1; }), 32); return () => clearInterval(h); }, [text]);
  return { shown: text.slice(0, n), done: n >= text.length, finish: () => setN(text.length) };
}

export default function Prologue() {
  const [i, setI] = useState(0);
  const line = SCRIPT[i];
  const tw = useTypewriter(t(line.key));
  const next = () => { if (!tw.done) return tw.finish(); if (i + 1 < SCRIPT.length) setI(i + 1); else go(); };
  const speaker = line.who === "nurs" ? (SCRIPT.slice(0, i).reverse().find((l) => l.who !== "nurs")!) : line;
  const moodOf = (who: "akylai" | "aktan") => (SCRIPT.slice(0, i + 1).reverse().find((l) => l.who === who)?.mood ?? "neutral");
  return (
    <div className="v2 scene3d" onClick={next}>
      <World3D progress={0} current={-1} view="yurt" className="dimmed" />
      <Hero who="akylai" side="left" mood={moodOf("akylai")} speaking={line.who === "akylai" && !tw.done} dim={speaker.who !== "akylai" || line.who === "nurs"} className={speaker.who === "akylai" ? "front" : "back"} />
      <Hero who="aktan" side="right" mood={moodOf("aktan")} speaking={line.who === "aktan" && !tw.done} dim={speaker.who !== "aktan" || line.who === "nurs"} className={speaker.who === "aktan" ? "front" : "back"} />
      {line.who === "nurs" ? (
        <div className="phone-msg"><div className="pm-head">💬 {t("name.nurs")} · Söz</div><div className="pm-bubble">{tw.shown}</div><div className="pm-read">{tw.done ? "✓✓" : ""}</div></div>
      ) : (
        <div className="dbox" role="dialog" aria-live="polite">
          <div className="dtext">
            <div className={`dname ${line.who}`}>{t(`name.${line.who}`)}</div>
            <p>{tw.shown}</p>
            {line.tags && tw.done && <div className="rules">{["Көр", "Текшер", "Ойлон", "Коргон"].map((w, k) => <span key={w} style={{ animationDelay: `${k * .25}s` }}>{w}</span>)}</div>}
            {tw.done && <div className="tap">▼ {t("ui.tapHint")}</div>}
          </div>
        </div>
      )}
      <div className="progress-dots">{SCRIPT.map((_, k) => <i key={k} className={k <= i ? "on" : ""} />)}</div>
      <button className="skip" onClick={(e) => { e.stopPropagation(); go(); }}>{t("ui.skip")} ›</button>
    </div>
  );
}
