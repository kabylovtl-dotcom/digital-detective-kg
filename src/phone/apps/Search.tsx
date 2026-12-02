import { useState } from "react";
import { t } from "../../i18n/i18n";
import { useGame } from "../ctx";
import { evidenceAvailable } from "../../engine/engine";
import { AppBar } from "../AppBar";
import { EvidenceView } from "./EvidenceView";

export function Search() {
  const { c, s, route, go, fx } = useGame();
  const [q, setQ] = useState("");
  const [done, setDone] = useState<string | null>(null);
  if (route.arg) return <EvidenceView id={route.arg} />;
  const run = (text: string) => { setQ(text); setDone(text); };
  const low = (done ?? "").toLowerCase();
  const entries = done ? c.search.filter((e) => e.keywords.some((k) => low.includes(k))) : [];
  const results = [...new Map(entries.flatMap((e) => e.results).filter((r) => evidenceAvailable(c, s, r.evidence)).map((r) => [r.evidence, r])).values()];
  const empty = entries.find((e) => e.emptyKey)?.emptyKey;
  const openEv = (id: string) => {
    const e = c.evidence.find((x) => x.id === id)!;
    go(e.app === "browser" ? { app: "browser", arg: id } : e.app === "lenta" ? { app: "lenta", arg: id } : { app: "search", arg: id });
  };
  return (
    <div className="app root">
      <AppBar root title={<span style={{ fontWeight: 900, color: "var(--safe)" }}>{t("app.search")}</span>} />
      <form className="row" style={{ padding: 10, flexWrap: "nowrap" }} onSubmit={(e) => { e.preventDefault(); run(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search.placeholder")} aria-label={t("search.placeholder")} maxLength={60} />
        <button className="btn" type="submit">{t("search.go")}</button>
      </form>
      <div className="scroll">
        {!done && <div style={{ padding: "0 16px" }}><p className="muted">{t("search.try")}</p>
          {c.searchSuggestKeys.map((k, i) => <button key={k} className={`chip${fx(`suggest:${i}`)}`} style={{ margin: 4 }} onClick={() => run(t(k))}>{t(k)}</button>)}</div>}
        {done && results.length === 0 && <p className="muted" style={{ padding: 16 }}>{t(empty ?? "search.none")}</p>}
        {results.map((r) => {
          const e = c.evidence.find((x) => x.id === r.evidence)!;
          return <button key={r.evidence} className={`result${fx(`result:${r.evidence}`)}`} onClick={() => openEv(e.id)}>
            <div className="dom">{r.ad && <span className="ad">{t("browser.ad")}</span>}{e.url ?? (e.app === "lenta" ? "lenta" : "izdo")}</div>
            <div className="tt">{t(e.titleKey)}</div>
          </button>;
        })}
        {done && <div style={{ padding: 16 }}>{c.searchSuggestKeys.map((k, i) => <button key={k} className={`chip${fx(`suggest:${i}`)}`} style={{ margin: 4 }} onClick={() => run(t(k))}>{t(k)}</button>)}</div>}
      </div>
    </div>
  );
}
