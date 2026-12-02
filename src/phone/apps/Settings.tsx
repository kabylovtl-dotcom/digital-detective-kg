import { setLang, t, useLang } from "../../i18n/i18n";
import { useGame } from "../ctx";
import { AppBar } from "../AppBar";
export function Settings() {
  const { sound, setSound } = useGame();
  const lang = useLang();
  return (
    <div className="app root">
      <AppBar root title={t("app.settings")} />
      <div className="scroll stack" style={{ padding: 16 }}>
        <label>{t("settings.lang")}</label>
        <div className="row">{(["ru", "ky"] as const).map((l) => <button key={l} className={`btn ${lang === l ? "" : "ghost"}`} onClick={() => setLang(l)}>{t(`lang.${l}`)}</button>)}</div>
        <label>{t("settings.sound")}</label>
        <div className="row"><button className={`btn ${sound ? "" : "ghost"}`} onClick={() => setSound(true)}>{t("settings.on")}</button><button className={`btn ${!sound ? "" : "ghost"}`} onClick={() => setSound(false)}>{t("settings.off")}</button></div>
      </div>
    </div>
  );
}
