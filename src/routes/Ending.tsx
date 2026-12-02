import { t } from "../i18n/i18n";
import type { Case, GameState } from "../engine/types";
import { CircleMap } from "../phone/apps/Circle";
import { hotspotTextKey } from "../phone/hotspots";

export function Scheme() {
  const nodes = ["fund", "dinara", "timur", "group"];
  return (
    <svg viewBox="0 0 360 110" width="100%" role="img" aria-label={t("end.scheme")}>
      {nodes.slice(1).map((_, i) => <line key={i} x1={45 + i * 90} y1={40} x2={135 + i * 90} y2={40} stroke="var(--danger)" strokeWidth={3} strokeDasharray="6 5" />)}
      {nodes.map((n, i) => <g key={n}><circle cx={45 + i * 90} cy={40} r={26} fill="var(--surface-3)" stroke="var(--danger)" strokeWidth={2} />
        <text x={45 + i * 90} y={46} textAnchor="middle" fontSize={18}>{["💸", "👤", "🙂", "🔒"][i]}</text>
        <text x={45 + i * 90} y={90} textAnchor="middle" fill="var(--text)" fontSize={11}>{t(`end.scheme.${n}`)}</text></g>)}
    </svg>
  );
}

export function Ending({ c, s, onAgain }: { c: Case; s: GameState; onAgain?: () => void }) {
  const e = c.endings.find((x) => x.id === s.ending)!;
  const found = c.flags.filter((f) => s.marked.includes(`${f.evidenceId}#${f.hotspot}`));
  const flagSet = new Set(c.flags.map((f) => `${f.evidenceId}#${f.hotspot}`));
  const wrong = s.marked.filter((h) => !flagSet.has(h));
  const missed = c.flags.filter((f) => !found.includes(f) && (s.opened.includes(f.evidenceId) || ["ev_scam_msg", "ev_fake_site", "ev_official_site"].includes(f.evidenceId)));
  return (
    <div className="ending">
      <div className={`tone ${e.tone}`}>
        <h2>{t(e.titleKey)}</h2>
        <p style={{ fontStyle: "italic" }}>{t(e.epilogueKey)}</p>
        <p>{t(e.textKey)}</p>
      </div>
      <h3>{t("end.flags")} · {t("end.score")}: {found.length}/{c.flags.length}</h3>
      <div>
        {found.map((f) => <div key={f.id} className="flagrow"><span className="st found" aria-label={t("end.found")}>✓</span><span>{t(f.titleKey)}<small>{t(f.explainKey)}</small></span></div>)}
        {missed.map((f) => <div key={f.id} className="flagrow"><span className="st missed" aria-label={t("end.missed")}>○</span><span>{t(f.titleKey)}<small>{t(f.explainKey)}</small></span></div>)}
        {wrong.map((h) => <div key={h} className="flagrow"><span className="st wrong" aria-label={t("end.wrong")}>?</span><span>{t("end.wrong")}<small>{t(hotspotTextKey(c, h))}</small></span></div>)}
      </div>
      <h3>{t("end.scheme")}</h3>
      <Scheme />
      <p className="muted">{t("end.scheme.text")}</p>
      <h3>{t("circle.title")}</h3>
      <div style={{ display: "grid", placeItems: "center" }}><CircleMap c={c} s={s} size={300} /></div>
      <div className="card" style={{ maxWidth: "none" }}>
        <h3>{t("end.help")}</h3>
        <ul>{["end.help1", "end.help2", "end.help3", "end.help4"].map((k) => <li key={k}>{t(k)}</li>)}</ul>
      </div>
      <p className="slogan">{t("app.slogan")}</p>
      <p className="muted" style={{ textAlign: "center" }}>{t("end.debrief")}</p>
      {onAgain && <button className="btn ghost" onClick={onAgain}>{t("end.again")}</button>}
    </div>
  );
}
