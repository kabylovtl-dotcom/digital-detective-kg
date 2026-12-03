import { useEffect, useRef } from "react";
import type { AlaTooWorld, NodeInfo } from "./world";

import { t } from "../../i18n/i18n";
const NODE_DEF = [["💸", "end.scheme.fund"], ["🎭", "end.scheme.dinara"], ["🙂", "end.scheme.timur"], ["🔒", "end.scheme.group"]];
export const nodes = (): NodeInfo[] => NODE_DEF.map(([icon, k]) => ({ icon, label: t(k) }));
export const isMobile = () => matchMedia("(max-width: 820px), (pointer: coarse)").matches;

/** Наклон телефона (гироскоп) или мышь → параллакс. На iOS нужен запрос разрешения по нажатию. */
export async function askGyro() {
  const D = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
  try { if (D?.requestPermission) await D.requestPermission(); } catch { /* отказ — работает мышь/касание */ }
}

export function World3D({ progress, current, view, className = "", night = false, warmth = 0 }: { progress: number; current: number; view: "overview" | "yurt" | number; className?: string; night?: boolean; warmth?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = useRef<AlaTooWorld | null>(null);
  const pending = useRef({ progress, current, view, warmth });
  pending.current = { progress, current, view, warmth };
  useEffect(() => {
    let alive = true;
    import("./world").then(({ AlaTooWorld }) => {
      if (!alive || !ref.current) return;
      const world = new AlaTooWorld(ref.current, { mobile: isMobile(), nodes: night ? [] : nodes(), night });
      w.current = world;
      world.setProgress(pending.current.progress, pending.current.current); world.view(pending.current.view); world.setWarmth(pending.current.warmth);
    });
    const onRes = () => w.current?.resize();
    const onMove = (e: PointerEvent) => w.current?.setTilt((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    const onOri = (e: DeviceOrientationEvent) => { if (e.gamma == null || e.beta == null) return; w.current?.setTilt(e.gamma / 30, (e.beta - 50) / 30); };
    addEventListener("resize", onRes); addEventListener("pointermove", onMove); addEventListener("deviceorientation", onOri);
    return () => { alive = false; removeEventListener("resize", onRes); removeEventListener("pointermove", onMove); removeEventListener("deviceorientation", onOri); w.current?.dispose(); w.current = null; };
  }, []);
  useEffect(() => { w.current?.setProgress(progress, current); }, [progress, current]);
  useEffect(() => { w.current?.view(view); }, [view]);
  useEffect(() => { w.current?.setWarmth(warmth); }, [warmth]);
  return <canvas ref={ref} className={`world3d ${className}`} />;
}
