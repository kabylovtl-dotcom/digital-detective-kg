import { t } from "../../i18n/i18n";
import { useGame } from "../ctx";
import { AppBar } from "../AppBar";
import { EvidenceView } from "./EvidenceView";

export function Browser() {
  const { c, s, route, go } = useGame();
  if (route.arg) return <EvidenceView id={route.arg} />;
  const hist = c.evidence.filter((e) => e.app === "browser" && s.opened.includes(e.id));
  return (
    <div className="app root">
      <AppBar root title={t("app.browser")} />
      <div className="scroll list">
        <button className="item" onClick={() => go({ app: "search" })}>🔎 <span>{t("search.placeholder")}</span></button>
        <h4 style={{ margin: "14px 16px 4px" }} className="muted">{t("browser.history")}</h4>
        {hist.length === 0 && <p className="muted" style={{ padding: "0 16px" }}>{t("browser.noHistory")}</p>}
        {hist.map((e) => <button key={e.id} className="item" onClick={() => go({ app: "browser", arg: e.id })}>🌐<span>{t(e.titleKey)}<small>{e.url}</small></span></button>)}
      </div>
    </div>
  );
}
