// Мини-библиотека жестов на Pointer Events: элемент следует за пальцем, по порогу — действие.
import type { PointerEvent as RPE, MouseEvent as RME } from "react";

type Opts = {
  axis?: "x" | "y" | "both";
  /** вызывается во время движения; верните false, чтобы отменить жест */
  onMove?: (dx: number, dy: number) => void;
  onEnd: (dx: number, dy: number, vx: number, vy: number) => void;
  /** начинать только если палец коснулся в этой зоне */
  startIf?: (e: RPE) => boolean;
};

/** Возвращает обработчики для onPointerDown/Move/Up/Cancel. Тап (смещение < 6px) пропускается дальше как обычный клик. */
export function drag(o: Opts) {
  let x0 = 0, y0 = 0, t0 = 0, active = false, moved = false, id = -1;
  return {
    onPointerDown(e: RPE) {
      if (o.startIf && !o.startIf(e)) return;
      active = true; moved = false; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = performance.now();
    },
    onPointerMove(e: RPE) {
      if (!active || e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!moved && Math.hypot(dx, dy) > 6) { moved = true; try { (e.currentTarget as Element).setPointerCapture(id); } catch { /* */ } }
      if (moved) o.onMove?.(o.axis === "y" ? 0 : dx, o.axis === "x" ? 0 : dy);
    },
    onPointerUp(e: RPE) {
      if (!active || e.pointerId !== id) return;
      active = false;
      const dx = e.clientX - x0, dy = e.clientY - y0, dt = Math.max(1, performance.now() - t0);
      if (moved) { e.preventDefault(); o.onEnd(o.axis === "y" ? 0 : dx, o.axis === "x" ? 0 : dy, dx / dt, dy / dt); }
    },
    onPointerCancel() { if (active) { active = false; if (moved) o.onEnd(0, 0, 0, 0); } },
    /** гасит клик после свайпа */
    onClickCapture(e: RME) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } },
  };
}

/** Резиновое сопротивление при тяге «не в ту сторону». */
export const rubber = (d: number, k = 0.35) => d * k;

import { useMemo, useRef } from "react";
/** Стабильные обработчики жеста; колбэки берутся из последнего рендера. */
export function useDrag(o: Opts) {
  const r = useRef(o); r.current = o;
  return useMemo(() => drag({
    axis: o.axis,
    startIf: (e) => (r.current.startIf ? r.current.startIf(e) : true),
    onMove: (dx, dy) => r.current.onMove?.(dx, dy),
    onEnd: (dx, dy, vx, vy) => r.current.onEnd(dx, dy, vx, vy),
  }), []);
}
