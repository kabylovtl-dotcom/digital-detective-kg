import { useState } from "react";
import { t, useLang } from "../i18n/i18n";
import { navigate } from "../nav";
import { useRoom } from "./useRoom";
import { C, decisionsOf, eventLabel, flagsOf } from "./teamStats";
import { CircleMap } from "../phone/apps/Circle";
import { initialState } from "../engine/engine";

export default function Monitor() {
  useLang();
  const { host, data, ok, control } = useRoom();
  const [hintFor, setHintFor] = useState<string | null>(null);
  if (!host) { navigate("/host"); return <></>; }
  const st = data?.control?.status;
  const teams = data?.teams ?? [];
  const feed = teams.flatMap((tm) => (tm.events ?? []).map((e: any) => ({ ...e, nick: tm.nickname }))).map((e) => ({ ...e, label: eventLabel(e) })).filter((e) => e.label).sort((a, b) => b.at - a.at).slice(0, 30);
  return (
    <div className="hq stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>🕵️ {t("mon.title")} · <span style={{ color: "var(--safe)" }}>{host.code}</span> <span className={`dot${ok ? " on" : ""}`} /></h1>
        <div className="row">
          {st === "PAUSED" ? <button className="btn safe" onClick={() => control("resume")}>{t("mon.resume")}</button> : <button className="btn ghost" onClick={() => control("pause")}>{t("mon.pause")}</button>}
          {st === "LOBBY" && <button className="btn safe" onClick={() => control("start")}>{t("host.start")}</button>}
          {st === "LOBBY" && <button className="btn ghost" onClick={() => control("pretest")}>{t("host.pretest")}</button>}
          {st === "PRETEST" && <button className="btn safe" onClick={() => control("start")}>{t("host.start")}</button>}
          <button className="btn ghost" onClick={() => control("posttest")}>{t("mon.posttest")}</button>
          <button className="btn danger" onClick={() => control("end")}>{t("mon.end")}</button>
          <button className="btn" onClick={() => navigate("/debrief")}>{t("mon.debrief")}</button>
        </div>
      </div>
      <div className="row"><b>{t("mon.inject")}:</b>{C.injects.map((id) => <button key={id} className="btn ghost" onClick={() => control("inject", { id })}>{t(`mon.inject.${id}`)}</button>)}</div>
      <div className="feed" aria-live="polite"><b>{t("mon.feed")}</b>{feed.map((e, i) => <div key={i}>«{e.nick}» {t(e.label!)}</div>)}</div>
      {teams.length === 0 && <p className="muted">{t("mon.noTeams")}</p>}
      <div className={`grid${teams.length > 8 ? " compact" : ""}`}>
        {teams.map((tm) => {
          const online = data!.now - tm.lastSeen <= 6000;
          const stuck = !tm.ending && tm.elapsed - (tm.lastActionAt ?? 0) >= 180;
          const f = flagsOf(tm);
          const fake = { ...initialState(C), vars: { ...C.initialVars, ...tm.vars } };
          return (
            <div key={tm.teamId} className={`team${stuck ? " stuck" : ""}`}>
              <div className="nick"><span className={`dot${online ? " on" : ""}`} />{tm.nickname}</div>
              <div>{tm.preTest ? "📝" : ""}{tm.postTest ? "📝" : ""} {t("mon.act")} {tm.currentNode} · {t("mon.opened")}: {(tm.openedEvidence ?? []).length}{stuck && <span className="pill" style={{ color: "var(--warn)" }}> {t("mon.stuck")}</span>}</div>
              <div>{t("mon.flags")}: <b style={{ color: "var(--safe)" }}>{f.ok}</b> / {C.flags.length} · {f.wrong} {t("mon.wrong")}</div>
              <div style={{ maxWidth: 160, alignSelf: "center" }}><CircleMap c={C} s={fake} size={160} /></div>
              <div>{decisionsOf(tm).map((d) => <span key={d.k} className={`pill ${d.bad ? "bad" : "good"}`}>{t(d.k)}</span>)}</div>
              {tm.ending && <div className="pill good">{t("mon.ending")}: {t(C.endings.find((e) => e.id === tm.ending)?.titleKey ?? "")}</div>}
              {hintFor === tm.teamId ? <div className="row">{Object.keys(C.hints).map((h) => <button key={h} className="btn ghost" style={{ fontSize: 14 }} onClick={() => { control("hint", { teamId: tm.teamId, hintId: h }); setHintFor(null); }}>{t(`mon.hint.${h}`)}</button>)}</div>
                : <button className="btn ghost" onClick={() => setHintFor(tm.teamId)}>💡 {t("mon.hint")}</button>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
