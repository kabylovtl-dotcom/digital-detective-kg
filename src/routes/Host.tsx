import { useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { setLang, t, useLang, type Lang } from "../i18n/i18n";
import { navigate } from "../nav";
import { api, session } from "../net/api";
import { useRoom } from "./useRoom";

export default function Host() {
  useLang();
  const { host, data, control } = useRoom();
  const [lang, setL] = useState<Lang>("ru");
  const [mode, setMode] = useState<"TEAM" | "SOLO">("TEAM");
  const [n, setN] = useState(6);
  const [busy, setBusy] = useState(false);
  const joinUrl = host ? `${location.origin}${import.meta.env.BASE_URL}join?code=${host.code}` : "";
  const qr = useMemo(() => { if (!joinUrl) return ""; const q = qrcode(0, "M"); q.addData(joinUrl); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }, [joinUrl]);

  if (!host) return (
    <div className="page" style={{ justifyContent: "center" }}>
      <div className="card stack">
        <h2>{t("host.title")}</h2>
        <label>{t("host.lang")}</label>
        <div className="row">{(["ru", "ky"] as const).map((l) => <button key={l} className={`btn ${lang === l ? "" : "ghost"}`} onClick={() => { setL(l); setLang(l); }}>{t(`lang.${l}`)}</button>)}</div>
        <label>{t("host.mode")}</label>
        <div className="row">{(["TEAM", "SOLO"] as const).map((m) => <button key={m} className={`btn ${mode === m ? "" : "ghost"}`} onClick={() => { setMode(m); setN(m === "SOLO" ? 30 : 6); }}>{m}</button>)}</div>
        <label>{t("host.teams")}<input type="number" min={1} max={mode === "SOLO" ? 30 : 12} value={n} onChange={(e) => setN(Number(e.target.value))} /></label>
        <button className="btn safe" disabled={busy} onClick={async () => { setBusy(true); const r = await api.createRoom({ lang, mode, maxTeams: n }); session.setHost(r); location.reload(); }}>{t("host.create")}</button>
      </div>
    </div>
  );

  return (
    <div className="hq">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div className="stack" style={{ alignItems: "center" }}>
          <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} aria-label="QR" />
          <div className="muted">{t("host.scan")}</div>
          <div className="muted" style={{ fontFamily: "monospace" }}>{location.host}/join</div>
        </div>
        <div className="stack" style={{ flex: 1, minWidth: 300, alignItems: "center" }}>
          <div className="muted">{t("host.code")}</div>
          <div className="bigcode">{host.code}</div>
          <h2>{t("host.joined")}: {data?.teams.length ?? 0} / {data?.meta.maxTeams ?? "–"}</h2>
          <div className="row" style={{ justifyContent: "center" }}>
            {data?.teams.length ? data.teams.map((tm) => <span key={tm.teamId} className="pill good" style={{ fontSize: 22, padding: "8px 14px" }}>{tm.nickname}</span>) : <span className="muted">{t("host.waiting")}</span>}
          </div>
          <div className="row">
            <button className="btn ghost" onClick={async () => { await control("pretest"); navigate("/monitor"); }}>{t("host.pretest")}</button>
            <button className="btn safe" onClick={async () => { await control("start"); navigate("/monitor"); }}>{t("host.start")}</button>
            <button className="btn ghost" onClick={() => navigate("/monitor")}>{t("host.monitor")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
