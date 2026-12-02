import { useState } from "react";
import { getLang, t, useLang } from "../i18n/i18n";
import { TESTS } from "../tests/score";

export function TestForm({ phase, onDone }: { phase: "pre" | "post"; onDone: (a: number[]) => void }) {
  useLang();
  const def = TESTS[phase];
  const ky = getLang() === "ky";
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<number[]>([]);
  const nRate = def.rate.length;
  const total = nRate + def.choice.length;
  const set = (idx: number, v: number) => setAns((a) => { const b = [...a]; b[idx] = v; return b; });
  const scale = (idx: number, label: string) => (
    <div className="stack" style={{ gap: 6, width: "100%" }}>
      <b>{label}</b>
      <div className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap", gap: 4 }} role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5, 6, 7].map((v) => <button key={v} role="radio" aria-checked={ans[idx] === v} className={`btn ${ans[idx] === v ? "" : "ghost"}`} style={{ padding: 0, flex: 1 }} onClick={() => set(idx, v)}>{v}</button>)}
      </div>
      <div className="row muted" style={{ justifyContent: "space-between", fontSize: 13 }}><span>{t("test.low")}</span><span>{t("test.high")}</span></div>
    </div>
  );
  const ready = i < nRate ? ans[i * 2] && ans[i * 2 + 1] : ans[nRate * 2 + (i - nRate)] !== undefined;
  const next = () => { if (i + 1 < total) setI(i + 1); else onDone(ans); };
  return (
    <div className="overlay" style={{ justifyContent: "flex-start", background: "var(--bg)", zIndex: 80 }}>
      <h2>{t(`test.${phase}`)} · {i + 1}/{total}</h2>
      {i === 0 && <p className="muted">{t("test.intro")}</p>}
      {i < nRate ? <>
        <div className="msg them" style={{ alignSelf: "center", maxWidth: "100%" }}>{ky ? def.rate[i].ky : def.rate[i].ru}</div>
        {scale(i * 2, t("test.manip"))}
        {scale(i * 2 + 1, t("test.conf"))}
      </> : (() => {
        const q = def.choice[i - nRate]; const idx = nRate * 2 + (i - nRate);
        return <><p><b>{ky ? q.ky : q.ru}</b></p>{(ky ? q.optionsKy : q.options).map((o, k) => <button key={k} className={`chip${ans[idx] === k ? " safe" : ""}`} style={{ width: "100%" }} aria-pressed={ans[idx] === k} onClick={() => set(idx, k)}>{o}</button>)}</>;
      })()}
      <button className="btn safe" disabled={!ready} onClick={next}>{t("test.next")}</button>
    </div>
  );
}

export default function Test() {
  const [done, setDone] = useState(false);
  const phase = new URLSearchParams(location.search).get("phase") === "post" ? "post" : "pre";
  return <div className="room"><div className="phone"><div className="screen">{done ? <div className="overlay"><h2>{t("test.done")}</h2></div> : <TestForm phase={phase} onDone={() => setDone(true)} />}</div></div></div>;
}
