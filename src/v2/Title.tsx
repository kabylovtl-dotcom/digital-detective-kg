import { useState } from "react";
import { LANGS, langChosen, setLang, t, useLang, type Lang } from "../i18n/i18n";
import { navigate } from "../nav";
import { World3D, askGyro } from "./world/World3D";
import { Chibi } from "./Hero";
import "./v2.css";
import "./hero.css";

const LANG_NAME: Record<Lang, string> = { ky: "Кыргызча", ru: "Русский", en: "English" };
const LANG_HELLO: Record<Lang, string> = { ky: "Тилди тандаңыз", ru: "Выберите язык", en: "Choose your language" };

export default function Title() {
  const cur = useLang();
  const [picked, setPicked] = useState(langChosen());
  const [go, setGo] = useState(false);
  const start = async () => { await askGyro(); setGo(true); setTimeout(() => navigate("/prologue"), 1400); };
  return (
    <div className={`v2 title3d${go ? " going" : ""}`}>
      <World3D progress={0} current={-1} view={go ? "yurt" : "overview"} />
      <div className="t-vignette" />
      <div className="t-top">
        <div className="logo3d"><span>DIGITAL</span><span>DETECTIVE</span></div>
        <div className="tag">{t("title.tag")}<small>{t("title.tagRu")}</small></div>
      </div>
      <Chibi who="akylai" className="t-chibi l" />
      <Chibi who="aktan" className="t-chibi r" />
      <div className="t-bottom">
        <button className="v2btn primary big" onClick={start}>{t("title.start")}</button>
        <button className="v2btn ghost" onClick={() => navigate("/host")}>{t("title.host")}</button>
        <div className="t-hint">{t("title.tilt")}</div>
      </div>
      {picked && <div className="t-langs">{LANGS.map((l) => <button key={l} className={l === cur ? "on" : ""} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}</div>}
      {!picked && (
        <div className="lang-pick">
          <div className="lp-box">
            <div className="lp-title">{LANGS.map((l) => <span key={l}>{LANG_HELLO[l]}</span>)}</div>
            {LANGS.map((l, i) => <button key={l} className="lp-btn" style={{ animationDelay: `${0.15 + i * 0.1}s` }} onClick={() => { setLang(l); setPicked(true); }}><b>{LANG_NAME[l]}</b><small>{l.toUpperCase()}</small></button>)}
          </div>
        </div>
      )}
      <div className="t-flash" />
    </div>
  );
}
