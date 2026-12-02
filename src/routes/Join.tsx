import { useState } from "react";
import { setLang, t, useLang, type Lang } from "../i18n/i18n";
import { navigate } from "../nav";
import { api, session } from "../net/api";
export default function Join() {
  useLang();
  const [code, setCode] = useState(new URLSearchParams(location.search).get("code") ?? "");
  const [nick, setNick] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setErr("");
    try {
      const c = code.trim().toUpperCase();
      const r = await api.join(c, nick.trim());
      session.setTeam({ code: c, teamId: r.teamId, nickname: nick.trim() });
      sessionStorage.removeItem("ddkg.game"); sessionStorage.removeItem("ddkg.queue"); sessionStorage.removeItem("ddkg.applied");
      setLang(r.lang as Lang);
      navigate("/play");
    } catch (e: any) { setErr(t(`join.err.${["code", "nick", "full"].includes(e.code) ? e.code : "net"}`)); }
    setBusy(false);
  };
  return (
    <div className="page" style={{ justifyContent: "center" }}>
      <form className="card stack" onSubmit={(e) => { e.preventDefault(); go(); }}>
        <h2>{t("join.title")}</h2>
        <label>{t("join.code")}<input value={code} maxLength={5} autoCapitalize="characters" onChange={(e) => setCode(e.target.value.toUpperCase())} style={{ fontSize: 28, letterSpacing: 6, textAlign: "center" }} /></label>
        <label>{t("join.nick")}<input value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} /></label>
        <small className="muted">{t("join.nickHint")}</small>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn safe" disabled={busy || code.length !== 5 || nick.trim().length < 2}>{t("join.go")}</button>
      </form>
    </div>
  );
}
