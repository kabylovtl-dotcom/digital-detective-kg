import { useEffect, useState } from "react";
import { api, session } from "../net/api";
export type RoomData = { meta: any; control: any; teams: any[]; now: number };
export function useRoom() {
  const host = session.host();
  const [data, setData] = useState<RoomData | null>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    if (!host) return;
    let stop = false;
    const poll = async () => {
      try { const d = await api.state(host.code, host.hostKey); if (!stop) { setData(d); setOk(true); } } catch (e: any) { if (e?.status === 403) { sessionStorage.removeItem("ddkg.host"); location.href = "/host"; return; } if (!stop) setOk(false); }
      if (!stop) setTimeout(poll, 2000);
    };
    poll();
    return () => { stop = true; };
  }, [host?.code]);
  const control = async (action: string, payload?: unknown) => { if (host) await api.control(host.code, host.hostKey, action, payload); };
  return { host, data, ok, control };
}
