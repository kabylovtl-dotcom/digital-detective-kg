import { useEffect, useRef, useState } from "react";
import { t } from "../../i18n/i18n";
import type { StoryState } from "../story/types";
import { rewindItems } from "../story/engine";
import { W, portrait } from "./useStory";
import { World3D } from "../world/World3D";
import { sound } from "../../sound";

/** Проход 2: тот же чат с Тимуром — назад, потом медленно вперёд, у каждого сообщения карточка тактики. */
export function Rewind({ st, onDone }: { st: StoryState; onDone: () => void }) {
  const items = rewindItems(W, st);
  // Что Нурс сделал в ответ: написал Тимуру, ответил в другом чате (маме) или нажал действие (удалил, вышел)
  const did = (tid?: string) => {
    const b = W.story.chapters.flatMap((c) => c.beats).find((x) => x.kind === "choice" && x.tid === tid) as { cid: string; options: { id: string; key: string; does?: string }[] } | undefined;
    const id = b && st.chosen.find((c) => c.startsWith(b.cid + ":"))?.split(":")[1];
    const o = b?.options.find((x) => x.id === id);
    return o?.does ? o.key : undefined;
  };
  const steps = items.filter((m) => !m.me).map((m) => ({ m, reply: items.find((r) => r.me && r.tid === m.tid), away: st.msgs.find((r) => r.me && r.tid === m.tid && r.chat !== "timur"), did: did(m.tid) }));
  const chat = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"back" | "play" | "final">("back");
  const [i, setI] = useState(0);
  useEffect(() => { sound.hum(true, "mech"); const h = setTimeout(() => setPhase("play"), 1400); return () => { clearTimeout(h); sound.hum(false); }; }, []);
  useEffect(() => { if (phase === "play") sound.warm(); }, [phase, i]);
  const cur = steps[i];
  useEffect(() => { chat.current?.querySelector(".now")?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [i, phase]);
  const next = () => { if (i + 1 < steps.length) setI(i + 1); else setPhase("final"); };
  // 3D: узлы сети этой главы загораются по одному вместе с карточками
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _lit = phase === "back" ? 1 : phase === "final" ? 3 : 1 + Math.floor(((i + 1) * 2) / steps.length);
  return (
    <div className="rewind">
      <World3D night progress={0} current={-1} view="overview" warmth={phase === "back" ? 0 : (i + 1) / Math.max(1, steps.length)} className="n-world" />
      <div className="rw-col">
        <div className="rw-head">{phase === "back" ? "⏪" : "▶"} {t("rw.title")} · {t("char.timur")}</div>
        <div className={`rw-chat ${phase}`} ref={chat}>
          {(phase === "back" ? [...items].reverse() : steps.slice(0, phase === "final" ? steps.length : i + 1).flatMap((s) => (s.reply ? [s.m, s.reply] : [s.m]))).map((m) => (
            <div key={m.n} className={`rw-b ${m.me ? "out" : "in"}${phase === "play" && (m === cur?.m || m === cur?.reply) ? " now" : ""}`}>{t(m.key ?? "")}</div>
          ))}
        </div>
        {phase === "play" && cur && (
          <div className="rw-cards" key={i}>
            {cur.m.tactic && <div className="rw-tac"><small>{i + 1}/{steps.length}</small><b>{t(cur.m.tactic)}</b><p>{t(cur.m.tactic + ".d")}</p></div>}
            {cur.m.personal && <div className="rw-tac personal"><b>{t("tac.personal")}</b></div>}
            {cur.reply?.warm && <div className="rw-say"><img src={portrait("akylai", "think")} alt="" /><p>{t("rw.warm")}</p></div>}
            {cur.away && <div className="rw-note">{t("rw.you")} → {t(`char.${cur.away.chat}`)}: «{t(cur.away.key ?? "")}»</div>}
            {cur.did && <div className="rw-note">{t("rw.you")}: {t(cur.did)}</div>}
            {!cur.reply && !cur.away && !cur.did && <div className="rw-note">{t("rw.silent")}</div>}
            <button className="v2btn primary" onClick={next}>{t("ui.next")} →</button>
          </div>
        )}
        {phase === "final" && (
          <div className="rw-cards">
            <div className="rw-say big"><img src={portrait("aktan", "neutral")} alt="" /><p>{t("rw.final")}</p></div>
            <button className="v2btn primary" onClick={onDone}>{t("ui.continue")} →</button>
          </div>
        )}
      </div>
    </div>
  );
}
