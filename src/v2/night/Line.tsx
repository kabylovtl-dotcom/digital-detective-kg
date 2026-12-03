import { useEffect, useState } from "react";
import { t } from "../../i18n/i18n";
import { sound } from "../../sound";

/** Чёрный экран, одна строка. Сначала настоящая тишина, потом текст медленно проявляется. */
/** kicker — маленькая строка над текстом («Глава 2»): заголовок главы. */
export function Line({ text, kicker, silence = 700, onNext }: { text: string; kicker?: string; silence?: number; onNext: () => void }) {
  const [shown, setShown] = useState(false);
  const [tap, setTap] = useState(false);
  useEffect(() => {
    if (!kicker) sound.hum(false); // заголовок главы не обрывает комнатный гул
    const a = setTimeout(() => setShown(true), silence);
    const b = setTimeout(() => setTap(true), silence + 1100);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [text]);
  return (
    <div className="n-line" onClick={() => (shown ? onNext() : (setShown(true), setTap(true)))} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onNext()}>
      {kicker && <div className={`n-kicker${shown ? " on" : ""}`}>{kicker}</div>}
      <p className={shown ? "on" : ""}>{text}</p>
      <small className={tap ? "on" : ""}>{t("n.tap")}</small>
    </div>
  );
}
