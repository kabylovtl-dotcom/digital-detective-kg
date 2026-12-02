import type { ReactNode } from "react";
import { t } from "../i18n/i18n";
import { useGame } from "./ctx";
import { Chevron } from "./icons";

/** iOS навбар. root — корневой экран приложения (крупный заголовок), иначе — вложенный с «‹ Назад». */
export function AppBar({ title, sub, avatar, right, root, backLabel, backCount, subClass }: { title: ReactNode; sub?: string; avatar?: ReactNode; right?: ReactNode; root?: boolean; backLabel?: string; backCount?: number; subClass?: string }) {
  const { back, fx } = useGame();
  if (root) return (
    <>
      <header className="navbar plain">
        <button className={`backbtn${fx("nav:back")}`} onClick={back} aria-label={t("nav.home")}><Chevron />{t("nav.home")}</button>
        <div className="right">{right}</div>
      </header>
      <div className="largetitle">{title}</div>
    </>
  );
  return (
    <header className="navbar">
      <button className={`backbtn${fx("nav:back")}`} onClick={back} aria-label={t("nav.back")}><Chevron />{backCount ? <span className="cnt">{backCount}</span> : backLabel}</button>
      <div className="center">{avatar}<b>{title}</b>{sub && <small className={subClass}>{sub}</small>}</div>
      <div className="right">{right}</div>
    </header>
  );
}
