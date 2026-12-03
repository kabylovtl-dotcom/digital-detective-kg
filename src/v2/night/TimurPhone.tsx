import { useEffect, useRef, useState } from "react";
import { t } from "../../i18n/i18n";
import { sound } from "../../sound";
import fin from "../../content/v2/finale.json";

/** Финал: телефон Тимура. 40 чатов, в каждом одно и то же. Один из них — Нурс. */
export function TimurPhone({ onDone }: { onDone: () => void }) {
  const names = fin.timurChats;
  const [n, setN] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (n >= names.length) { // все 40 на месте — список возвращается к Нурсу
      const h = setTimeout(() => list.current?.querySelector(".you")?.scrollIntoView({ behavior: "smooth", block: "center" }), 900);
      return () => clearTimeout(h);
    }
    const h = setTimeout(() => {
      setN(n + 1);
      if (n % 4 === 0) sound.notify();
      list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
    }, n < 6 ? 420 : 130);
    return () => clearTimeout(h);
  }, [n]);
  // Одна ночь: все сообщения ушли между 23:20 и 00:40, Нурсу — в 00:13
  const time = (i: number, name: string) => { if (name === fin.nurs) return "00:13"; const m = 80 - i * 2; return m >= 40 ? `00:${String(m - 40).padStart(2, "0")}` : `23:${String(m + 20).padStart(2, "0")}`; };
  return (
    <div className="n-tp">
      <div className="n-tp-phone">
        <div className="n-tp-head">{t("n.tp.title")}<small>{n}</small></div>
        <div className="n-tp-list" ref={list}>
          {names.slice(0, n).map((name, i) => (
            <div key={name} className={`n-tp-row${name === fin.nurs ? " you" : ""}`}>
              <i>{name.replace(/[^\p{L}]/gu, "").slice(0, 1).toUpperCase()}</i>
              <div><b>{name}{name === fin.nurs && <em>{t("n.tp.you")}</em>}</b><span>{t("n.tp.preview")}</span></div>
              <time>{time(i, name)}</time>
            </div>
          ))}
        </div>
      </div>
      {n >= names.length && (
        <div className="n-tp-sum">
          <p>{t("n.tp.sum")}</p>
          <button className="v2btn primary" onClick={onDone}>{t("ui.next")}</button>
        </div>
      )}
    </div>
  );
}
