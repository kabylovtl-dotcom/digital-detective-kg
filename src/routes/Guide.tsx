import { t, useLang } from "../i18n/i18n";
export default function Guide() {
  useLang();
  return (
    <div className="hq" style={{ maxWidth: 900, margin: "0 auto" }}>
      <h1>{t("guide.title")}</h1>
      <p>{t("guide.goal")}</p>
      <p>{t("guide.warn")}</p>
      <p><b>{t("guide.timing")}</b></p>
      <h2>{t("deb.s8")}</h2>
      <ol>{[1, 2, 3, 4, 5, 6, 7, 8].map((i) => <li key={i}>{t(`deb.q${i}`)}</li>)}</ol>
      <p className="slogan" style={{ textAlign: "left" }}>«{t("deb.main")}»</p>
      <p>{t("end.help1")}</p>
      <button className="btn noprint" onClick={() => print()}>{t("guide.print")}</button>
    </div>
  );
}
