import { useEffect, useState } from "react";
import { LANGS, langChosen, setLang, t, useLang, type Lang } from "../i18n/i18n";
import { navigate } from "../nav";
import { World3D, askGyro } from "./world/World3D";
import { NightFx } from "./night/NightFx";
import { sound } from "../sound";
import { W, START } from "./hq/useStory";
import "./v2.css";
import "../styles/night.css";

const LANG_NAME: Record<Lang, string> = { ky: "Кыргызча", ru: "Русский", en: "English" };

/** Титул ночной версии: тишина, одно окно в горах, 23:47. Тап «Начать» — разрешение на звук, затемнение, сразу телефон. */
export default function Title() {
  const cur = useLang();
  const [picked, setPicked] = useState(langChosen());
  const [ready, setReady] = useState(false);
  const [go, setGo] = useState(false);
  useEffect(() => { if (!picked) return; const h = setTimeout(() => setReady(true), 1000); return () => clearTimeout(h); }, [picked]);
  const start = async (ch = 0) => {
    await askGyro();
    sound.hum(true); // первый звук — после тапа: комнатный гул
    setGo(true);
    for (const k of ["ddkg.v2", "ddkg.v2.cp", "ddkg.v2.intro", "ddkg.v2.route", "ddkg.v2.stack"]) sessionStorage.removeItem(k);
    sessionStorage.setItem(START, String(ch));
    setTimeout(() => navigate("/game"), 1200);
  };
  return (
    <div className={`v2 night n-title${go ? " going" : ""}`}>
      <World3D night progress={0} current={-1} view="overview" warmth={0} className="n-world" />
      <NightFx />
      <div className="n-title-in">
        <div className="n-brand">DIGITAL DETECTIVE KG</div>
        {picked ? (
          <>
            <div className="n-clock">23:47</div>
            <p className="n-sub">{t("n.title.sub")}</p>
            <div className={`n-start${ready ? " on" : ""}`}>
              <button className="v2btn primary" onClick={() => start()} disabled={!ready}>{t("n.title.start")}</button>
              <p className="n-warn">{t("n.title.warn")}</p>
              <p className="n-faint">{t("n.title.phones")}</p>
              <div className="n-chapters" aria-label={t("ui.chapters")}>
                {W.story.chapters.map((c, i) => (
                  <button key={c.id} disabled={!ready} onClick={() => start(i)}><small>{i === W.story.chapters.length - 1 ? t("n.final") : `${t("ui.chapter")} ${c.num}`}</small>{t(c.titleKey)}</button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="n-langpick">{LANGS.map((l) => <button key={l} className="v2btn ghost" onClick={() => { setLang(l); setPicked(true); }}>{LANG_NAME[l]}</button>)}</div>
        )}
      </div>
      {picked && (
        <div className="n-title-foot">
          <div className="n-langs">{LANGS.map((l) => <button key={l} className={l === cur ? "on" : ""} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}</div>
          <button className="n-trainer" onClick={() => navigate("/host")}>{t("n.title.trainer")}</button>
        </div>
      )}
      <div className="n-black" />
    </div>
  );
}
