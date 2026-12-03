import { useEffect } from "react";
import { ensureGrain } from "./fx";

/** Свет от экрана (холодный → тёплый), виньетка и зерно. `dark` — экран погас. */
export function NightFx({ dark = false }: { dark?: boolean }) {
  useEffect(ensureGrain, []);
  return (
    <div className={`n-fx${dark ? " dark" : ""}`} aria-hidden>
      <div className="n-light cold" />
      <div className="n-light warm" />
      <div className="n-vignette" />
      <div className="n-grain" />
    </div>
  );
}
