import { useEffect, useState } from "react";
import { t } from "../../i18n/i18n";
import { sound } from "../../sound";

/** Чёрный экран, одна строка. Сначала настоящая тишина, потом текст медленно проявляется. */
export function Line({ text, silence = 700, onNext }: { text: string; silence?: number; onNext: () => void }) {
  const [shown, setShown] = useState(false);
  const [tap, setTap] = useState(false);
  useEffect(() => {
    sound.hum(false);
    const a = setTimeout(() => setShown(true), silence);
    const b = setTimeout(() => setTap(true), silence + 1100);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [text]);
  return (
    <div className="n-line" onClick={() => (shown ? onNext() : (setShown(true), setTap(true)))} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onNext()}>
      <p className={shown ? "on" : ""}>{text}</p>
      <small className={tap ? "on" : ""}>{t("n.tap")}</small>
    </div>
  );
}
