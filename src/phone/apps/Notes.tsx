import { useState } from "react";
import { t } from "../../i18n/i18n";
import { useGame } from "../ctx";
import { hotspotTextKey } from "../hotspots";
import { AppBar } from "../AppBar";

export function Notes() {
  const { c, s, dispatch, fx } = useGame();
  const [tab, setTab] = useState<"marked" | "evidence" | "links">("marked");
  const [sel, setSel] = useState<string[]>([]);
  const ev = c.evidence.filter((e) => s.opened.includes(e.id) || (e.id === "ev_group_shot" && s.vars.group_shot));
  const title = (id: string) => (id.startsWith("chat:") ? "💬" : t(c.evidence.find((e) => e.id === id)?.titleKey ?? id));
  const toggle = (id: string) => setSel((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x.slice(-1), id]));
  return (
    <div className="app root">
      <AppBar root title={t("app.notes")} />
      <p className="muted" style={{ margin: "0 16px" }}>{t("notes.hidden")}</p>
      <div className="tabs" role="tablist">
        {(["marked", "evidence", "links"] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} className={`${tab === k ? "on" : fx(`tab:${k}`)}`} onClick={() => setTab(k)}>{t(`notes.${k}`)}{k === "marked" ? ` (${s.marked.length})` : ""}</button>)}
      </div>
      <div className="scroll">
        {tab === "marked" && (s.marked.length === 0 ? <p className="muted" style={{ padding: 16 }}>{t("notes.emptyMarked")}</p> :
          s.marked.map((h) => <div key={h} className="notes-item row" style={{ flexWrap: "nowrap" }}>
            <span style={{ flex: 1 }}>🔍 {t(hotspotTextKey(c, h))}<small>{title(h.split("#")[0])}</small></span>
            <button className="iconbtn" aria-label="×" onClick={() => dispatch({ type: "mark", hotspot: h })}>×</button></div>))}
        {tab === "evidence" && <>
          {ev.length === 0 ? <p className="muted" style={{ padding: 16 }}>{t("notes.emptyEvidence")}</p> : <p className="muted" style={{ padding: "8px 14px" }}>{t("notes.pickTwo")}</p>}
          {ev.map((e) => <button key={e.id} className={`pick${sel.includes(e.id) ? " on" : ""}${sel.includes(e.id) ? "" : fx(`pick:${e.id}`)}`} aria-pressed={sel.includes(e.id)} onClick={() => toggle(e.id)}>{sel.includes(e.id) ? "◉" : "○"} {t(e.titleKey)}</button>)}
          {sel.length === 2 && <div style={{ padding: 14 }}><button className={`btn${fx("connect")}`} onClick={() => { dispatch({ type: "link", a: sel[0], b: sel[1] }); setSel([]); setTab("links"); }}>{t("notes.connect")}</button></div>}
        </>}
        {tab === "links" && (s.links.length === 0 ? <p className="muted" style={{ padding: 16 }}>{t("notes.noLinks")}</p> :
          s.links.map(([a, b]) => <div key={a + b} className="notes-item row" style={{ flexWrap: "nowrap" }}>
            <span style={{ flex: 1 }}>{title(a)} 🔗 {title(b)}</span>
            <button className="iconbtn" aria-label="×" onClick={() => dispatch({ type: "link", a, b })}>×</button></div>))}
      </div>
    </div>
  );
}
