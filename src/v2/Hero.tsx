import { useEffect, useRef, useState } from "react";
import "./hero.css";
import { asset } from "../asset";

export type HeroMood = "happy" | "serious" | "think" | "alert" | "neutral" | "proud";
const EMOTE: Record<HeroMood, string[]> = {
  happy: ["✨", "✦", "✨"], proud: ["⭐", "✦"], alert: ["!"], think: ["·", "·", "·"], serious: ["🔍"], neutral: [],
};

/** Живой герой: дыхание, покачивание при речи, реакция на смену эмоции. */
export function Hero({ who, mood, speaking, side = "left", dim, className = "" }: { who: "akylai" | "aktan"; mood: HeroMood; speaking?: boolean; side?: "left" | "right" | "center"; dim?: boolean; className?: string }) {
  const [react, setReact] = useState(0);
  const prev = useRef(mood);
  useEffect(() => { if (prev.current !== mood) { prev.current = mood; setReact((x) => x + 1); } }, [mood]);
  useEffect(() => { setReact((x) => x + 1); }, []);
  return (
    <div className={`hero2 ${side}${dim ? " dim" : ""}${speaking ? " talk" : ""} m-${mood} ${className}`}>
      <div className="h-glow" />
      <div className="h-shadow" />
      <div key={react} className="h-react">
        <div className="h-breathe">
          <img src={asset(`/art/${who}.webp`)} alt="" draggable={false} />
        </div>
      </div>
      {!dim && EMOTE[mood].length > 0 && (
        <div key={`e${react}`} className={`emote e-${mood}`} aria-hidden>
          {EMOTE[mood].map((e, i) => <span key={i} style={{ animationDelay: `${i * 0.12}s` }}>{e}</span>)}
        </div>
      )}
    </div>
  );
}

export function Chibi({ who, className = "" }: { who: "akylai" | "aktan"; className?: string }) {
  return <img className={`chibi ${className}`} src={asset(`/art/chibi_${who}.webp`)} alt="" draggable={false} />;
}
