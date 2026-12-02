import { useEffect, useState } from "react";
import { t } from "../../i18n/i18n";
import { useGame } from "../ctx";
import { actionAvailable } from "../../engine/engine";
import { AppBar } from "../AppBar";
import { Back, Book, Fwd, Lock, Share, Tabs, Warn } from "../icons";
import type { Block } from "../../engine/types";

/** Улика из блоков: Safari (сайты), профиль Lenta, поиск по картинке. «Режим улик» — 🔍. */
export function EvidenceView({ id }: { id: string }) {
  const { c, s, dispatch, toast, back, fx } = useGame();
  const [evMode, setEvMode] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const e = c.evidence.find((x) => x.id === id)!;
  useEffect(() => { dispatch({ type: "open", id }); const h = setTimeout(() => setLoaded(true), e.app === "browser" ? 700 : 0); return () => clearTimeout(h); }, [id]);
  const skin = e.app === "browser" ? (id === "ev_fake_site" ? "fake" : id === "ev_official_site" ? "official" : "news") : e.app === "lenta" ? "profile" : "search";
  const tap = (hs: string, action?: string) => {
    if (evMode) {
      const full = `${id}#${hs}`; const on = s.marked.includes(full);
      dispatch({ type: "mark", hotspot: full }); toast(on ? "toast.unmarked" : "toast.marked"); navigator.vibrate?.(15); return;
    }
    if (action) {
      const a = c.actions.find((x) => x.id === action);
      if (a && actionAvailable(c, s, a)) { dispatch({ type: "act", id: action }); if (a.toastKey) toast(a.toastKey); }
    }
  };
  const blocks = e.blocks ?? [];
  const urlBlock = blocks.find((b) => b.kind === "url");
  const evBtn = <button className={`iconbtn${evMode ? " on" : fx("evmode")}`} aria-pressed={evMode} aria-label={t("browser.evidenceMode")} title={t("browser.evidenceMode")} onClick={() => setEvMode(!evMode)}>🔍</button>;
  const body = (
    <div className={`scroll${evMode ? " ev-mode" : ""}`}>
      {loaded && <div className={`site ${skin}`}>
        {urlBlock && evMode && <Blk id={id} b={urlBlock} tap={tap} />}
        {blocks.filter((b) => b.kind !== "url").map((b) => <Blk key={b.hs} id={id} b={b} tap={tap} />)}
      </div>}
    </div>
  );
  if (e.app !== "browser") return (
    <div className="app">
      <AppBar title={t(e.titleKey)} backLabel={t("nav.back")} right={evBtn} />
      {evMode && <div className="evbanner" role="status">{t("browser.evidenceOn")}</div>}
      {body}
    </div>
  );
  const secure = id !== "ev_fake_site";
  return (
    <div className="app">
      <div className="safari-top" />
      {evMode && <div className="evbanner" role="status">{t("browser.evidenceOn")}</div>}
      {body}
      <div className="safari-bottom">
        <div className="addr">
          <span className="aa">aA</span>
          {secure ? <Lock size={13} /> : <><Warn /><span className="ns">{t("safari.notSecure")} —</span></>}
          <span>{e.url}</span>
          {!loaded && <span className="load" />}
        </div>
        <div className="tools">
          <button className={`iconbtn backbtn${fx("nav:back")}`} onClick={back} aria-label={t("nav.back")}><Back /></button>
          <span className="iconbtn"><Fwd /></span>
          <span className="iconbtn"><Share /></span>
          {evBtn}
          <span className="iconbtn"><Book /></span>
          <span className="iconbtn"><Tabs /></span>
        </div>
      </div>
    </div>
  );
}

function Blk({ id, b, tap }: { id: string; b: Block; tap: (hs: string, a?: string) => void }) {
  const { s } = useGame();
  const marked = s.marked.includes(`${id}#${b.hs}`);
  const done = b.action === "a_fill_form" ? s.vars.filled : b.action === "a_submit_form" ? s.vars.submitted : 0;
  const text = b.kind === "field" && s.vars.filled ? t(b.textKey).split(" · ").map((f) => `${f}: ••••••`).join("\n") : t(b.textKey);
  return (
    <div role="button" tabIndex={0} className={`blk ${b.kind === "button" ? "btn-b" : b.kind}${marked ? " marked" : ""}`} style={{ whiteSpace: "pre-line", opacity: done ? .6 : 1 }}
      onClick={() => tap(b.hs!, b.action)} onKeyDown={(e) => { if (e.key === "Enter") tap(b.hs!, b.action); }}>
      {text}{done ? " ✓" : ""}
    </div>
  );
}
