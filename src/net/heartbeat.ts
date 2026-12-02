import { api, type RoomControl } from "./api";
import { queue } from "./queue";

/** Heartbeat каждые 2 с; при ошибке — 2 → 4 → 8 → 10 с. Сюжет от сети не зависит. */
export function startHeartbeat(code: string, teamId: string, getState: () => unknown, onControl: (c: RoomControl) => void, onNet: (ok: boolean) => void) {
  let stopped = false, delay = 2000, timer = 0;
  const tick = async () => {
    if (stopped) return;
    const events = queue.peek();
    try {
      const res = await api.heartbeat(code, teamId, { events, state: getState() });
      if (!res.limited) queue.ack(events.length);
      onControl(res.control); onNet(true); delay = 2000;
    } catch (e: any) {
      onNet(e?.status === 429);
      delay = e?.status === 429 ? 2000 : Math.min(10000, delay * 2);
    }
    timer = window.setTimeout(tick, delay);
  };
  timer = window.setTimeout(tick, 300);
  return () => { stopped = true; clearTimeout(timer); };
}
