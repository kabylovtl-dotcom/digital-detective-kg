import { t } from "../../i18n/i18n";
import { charName, grad, useGame } from "../ctx";
import { evidenceAvailable } from "../../engine/engine";
import { Avatar } from "../Avatar";
import { AppBar } from "../AppBar";
import { EvidenceView } from "./EvidenceView";

const PIC: Record<string, string> = { p0: "🏫", p1: "⚽", p2: "💸", p3: "🥲", p4: "🌸", p5: "🏔️" };

export function Lenta() {
  const { c, s, route, go, fx } = useGame();
  if (route.arg) return <EvidenceView id={route.arg} />;
  const posts = c.feed.filter((p) => !p.opens || evidenceAvailable(c, s, p.opens));
  const people = ["me", "aiperi", "aibek", "meerim", "sanzhar"];
  return (
    <div className="app root">
      <AppBar root title={<span style={{ fontWeight: 800, fontStyle: "italic", fontFamily: "Georgia, serif" }}>{t("app.lenta")}</span>} />
      <div className="scroll">
        <div className="stories">{people.map((p) => <span key={p} className="story"><span className="ring"><Avatar name={t(charName(c, p))} colors="#999,#777" /></span>{t(charName(c, p))}</span>)}</div>
        {posts.map((p) => (
          <button key={p.id} className={`post${fx(`post:${p.id}`)}`} onClick={p.opens ? () => go({ app: "lenta", arg: p.opens }) : undefined}>
            <div className="row"><Avatar small name={t(charName(c, p.author))} colors={p.avatar} /><b style={{ fontSize: 14 }}>{t(charName(c, p.author))}</b><span style={{ marginLeft: "auto", color: "#000" }}>•••</span></div>
            <div className="pic" style={{ background: grad(p.avatar) }}>{PIC[p.id] ?? "📷"}</div>
            <div className="acts" aria-hidden>♡ 💬 ↗</div>
            <div><b>{t(charName(c, p.author))}</b> {t(p.textKey)}</div>
            {p.opens && <small style={{ color: "#007AFF" }}>{t("lenta.open")} ›</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
