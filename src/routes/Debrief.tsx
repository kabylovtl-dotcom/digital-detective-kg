import { useEffect, useState } from "react";
import { t, useLang } from "../i18n/i18n";
import { navigate } from "../nav";
import { useRoom } from "./useRoom";
import { C, has } from "./teamStats";
import { Scheme } from "./Ending";
import { CircleMap } from "../phone/apps/Circle";
import { initialState } from "../engine/engine";
import { TESTS, score } from "../tests/score";

const SLIDES = 8;
function HBar({ label, v, max }: { label: string; v: number; max: number }) {
  return <div className="hbar"><span>{label}</span><div className="bar"><i style={{ width: `${max ? (v / max) * 100 : 0}%` }} /></div><b>{v}</b></div>;
}

export default function Debrief() {
  useLang();
  const { host, data } = useRoom();
  const [i, setI] = useState(0);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "ArrowRight") setI((x) => Math.min(SLIDES - 1, x + 1)); if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1)); };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, []);
  if (!host) { navigate("/host"); return <></>; }
  const teams = data?.teams ?? [];
  const n = teams.length || 1;
  const flagCount = (id: string) => teams.filter((tm) => (tm.foundFlags ?? []).includes(id)).length;
  const cats = [...new Set(C.flags.map((f) => f.category))].map((cat) => ({ cat, v: teams.reduce((a, tm) => a + C.flags.filter((f) => f.category === cat && (tm.foundFlags ?? []).includes(f.id)).length, 0) })).sort((a, b) => b.v - a.v);
  const rare = [...C.flags].sort((a, b) => flagCount(a.id) - flagCount(b.id)).slice(0, 6);
  const count = (fn: (tm: any) => boolean) => teams.filter(fn).length;
  const avgVar = (k: string) => teams.length ? Math.round((teams.reduce((a, tm) => a + (tm.vars?.[k] ?? 0), 0) / teams.length) * 10) / 10 : 0;
  const avgState = { ...initialState(C), vars: { ...C.initialVars, ...Object.fromEntries(["c_mama", "c_erlan", "c_aiperi", "c_class", "c_teacher", "c_timur", "c_group", "timur_started", "in_group"].map((k) => [k, avgVar(k)])) } };
  const answers = teams.flatMap((tm) => (tm.finalActions ?? []).filter((x: string) => x.trim()).map((x: string, j: number) => ({ id: `${tm.teamId}:${j}`, x })));

  const csv = () => {
    const rows = [["team", "flags_found", "flags_wrong", "forwarded", "filled_form", "submitted", "in_group", "left_group", "told_adult", "ending", "pre_discr", "post_discr", "pre_safe", "post_safe"]];
    for (const tm of teams) { const v = tm.vars ?? {}; rows.push([tm.nickname, (tm.foundFlags ?? []).join("|"), (tm.wrongFlags ?? []).length, +has(tm, "a_forward_scam"), v.filled ?? 0, v.submitted ?? 0, v.in_group ?? 0, v.left_group ?? 0, v.told_adult ?? 0, tm.ending ?? "", score(TESTS.pre, tm.preTest)?.discr ?? "", score(TESTS.post, tm.postTest)?.discr ?? "", score(TESTS.pre, tm.preTest)?.safe ?? "", score(TESTS.post, tm.postTest)?.safe ?? ""].map(String)); }
    const blob = new Blob(["﻿" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `debrief-${host.code}.csv`; a.click();
  };

  const slides = [
    <><h2>1. {t("deb.s1")}</h2>{cats.map((c) => <HBar key={c.cat} label={t(`cat.${c.cat}`)} v={c.v} max={Math.max(...cats.map((x) => x.v), 1)} />)}</>,
    <><h2>2. {t("deb.s2")}</h2>{rare.map((f) => <HBar key={f.id} label={t(f.titleKey)} v={flagCount(f.id)} max={n} />)}</>,
    <><h2>3. {t("deb.s3")}</h2>
      <HBar label={t("deb.forwarded")} v={count((tm) => has(tm, "a_forward_scam") || has(tm, "a_hype_class"))} max={n} />
      <HBar label={t("deb.filled")} v={count((tm) => tm.vars?.filled)} max={n} />
      <HBar label={t("deb.joined")} v={count((tm) => tm.vars?.in_group)} max={n} />
      <HBar label={t("deb.left")} v={count((tm) => tm.vars?.left_group)} max={n} />
      <HBar label={t("deb.told")} v={count((tm) => tm.vars?.told_adult)} max={n} />
      <h3>{t("deb.endings")}</h3>{C.endings.map((e) => <HBar key={e.id} label={t(e.titleKey)} v={count((tm) => tm.ending === e.id)} max={n} />)}</>,
    <><h2>4. {t("deb.s4")}</h2><div className="row" style={{ justifyContent: "center", gap: 40 }}><CircleMap c={C} s={avgState} size={380} />
      <div className="stack"><HBar label={t("deb.isoAvg")} v={avgVar("isolation")} max={10} /><HBar label={t("deb.circleAvg")} v={avgVar("circle")} max={10} /></div></div></>,
    <><h2>5. {t("deb.s5")}</h2><Scheme /><p style={{ fontSize: 24 }}>{t("end.scheme.text")}</p></>,
    (() => {
      const agg = (ph: "pre" | "post") => { const r = teams.map((tm) => score(TESTS[ph], ph === "pre" ? tm.preTest : tm.postTest)).filter(Boolean) as NonNullable<ReturnType<typeof score>>[];
        const a = (k: "discr" | "conf" | "safe") => r.length ? Math.round((r.reduce((x, y) => x + y[k], 0) / r.length) * 10) / 10 : 0; return { n: r.length, discr: a("discr"), conf: a("conf"), safe: a("safe") }; };
      const p = agg("pre"), q = agg("post");
      return <><h2>6. {t("deb.s6")}</h2>{p.n + q.n === 0 ? <p className="muted">{t("deb.noTests")}</p> : <>
        <h3>{t("deb.discr")}</h3><HBar label={t("deb.pre")} v={p.discr} max={6} /><HBar label={t("deb.post")} v={q.discr} max={6} />
        <h3>{t("deb.conf")}</h3><HBar label={t("deb.pre")} v={p.conf} max={7} /><HBar label={t("deb.post")} v={q.conf} max={7} />
        <h3>{t("deb.safe")}</h3><HBar label={t("deb.pre")} v={p.safe} max={100} /><HBar label={t("deb.post")} v={q.safe} max={100} /></>}</>;
    })(),
    <><h2>7. {t("deb.s7")}</h2><div className="stack">{answers.filter((a) => !hidden.includes(a.id)).map((a) => <div key={a.id} className="row card" style={{ maxWidth: "none", fontSize: 22 }}><span style={{ flex: 1 }}>«{a.x}»</span><button className="btn ghost noprint" onClick={() => setHidden((h) => [...h, a.id])}>{t("deb.hide")}</button></div>)}</div></>,
    <><h2>8. {t("deb.s8")}</h2><ol style={{ fontSize: 24, lineHeight: 1.6 }}>{[1, 2, 3, 4, 5, 6, 7, 8].map((k) => <li key={k}>{t(`deb.q${k}`)}</li>)}</ol><p className="slogan" style={{ fontSize: 26 }}>«{t("deb.main")}»</p></>,
  ];
  return (
    <div className="hq">
      <div className="row noprint" style={{ justifyContent: "space-between" }}>
        <h1>{t("deb.title")} · {teams.length} {t("deb.teamsN")}</h1>
        <div className="row">
          <button className="btn ghost" onClick={() => setI(Math.max(0, i - 1))} aria-label="prev">{t("deb.prev")}</button>
          <b>{i + 1}/{SLIDES}</b>
          <button className="btn ghost" onClick={() => setI(Math.min(SLIDES - 1, i + 1))} aria-label="next">{t("deb.next")}</button>
          <button className="btn" onClick={csv}>{t("deb.csv")}</button>
          <button className="btn ghost" onClick={() => navigate("/monitor")}>{t("host.monitor")}</button>
        </div>
      </div>
      <div className="slide">{slides[i]}</div>
    </div>
  );
}
