import { useEffect, useState } from "react";
import { t } from "../../i18n/i18n";
import { navigate } from "../../nav";
import { sound } from "../../sound";

/** «Мне тяжело»: мягкая остановка в любой сцене. Звук тревоги и фон сразу стихают. */
export function Pause({ onBack }: { onBack: () => void }) {
  const [inhale, setInhale] = useState(true);
  useEffect(() => { sound.anxiety(0); const h = setInterval(() => setInhale((x) => !x), 4000); return () => clearInterval(h); }, []);
  return (
    <div className="n-pause" role="dialog" aria-modal="true" aria-labelledby="n-pause-h">
      <div className="in">
        <h2 id="n-pause-h">{t("pause.title")}</h2>
        <p>{t("pause.text")}</p>
        <div className="n-breath" aria-live="polite"><span>{t(inhale ? "pause.in" : "pause.out")}</span></div>
        <div className="n-help">{t("pause.help")}</div>
        <div className="row">
          <button className="v2btn primary" onClick={onBack}>{t("pause.back")}</button>
          <button className="v2btn ghost" onClick={() => navigate("/")}>{t("pause.exit")}</button>
        </div>
      </div>
    </div>
  );
}
