import { t, useLang } from "../i18n/i18n";
import { navigate } from "../nav";
import { session } from "../net/api";
export default function Home() {
  useLang();
  const demo = () => { session.setTeam(null); sessionStorage.removeItem("ddkg.game"); navigate("/play"); };
  return (
    <div className="page" style={{ justifyContent: "center" }}>
      <div className="logo-title">🕵️ {t("app.title")}</div>
      <div className="slogan">{t("app.slogan")}<br /><small className="muted">{t("app.sloganRu")}</small></div>
      <div className="card stack">
        <button className="btn safe" onClick={() => navigate("/join")}>{t("home.team")}</button>
        <button className="btn" onClick={() => navigate("/host")}>{t("home.host")}</button>
        <button className="btn ghost" onClick={demo}>{t("home.demo")}</button>
        <button className="btn ghost" onClick={() => navigate("/guide")}>{t("home.guide")}</button>
      </div>
    </div>
  );
}
