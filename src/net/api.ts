export type RoomControl = {
  status: "LOBBY" | "PRETEST" | "PLAYING" | "PAUSED" | "POSTTEST" | "DEBRIEF" | "ENDED";
  startedAt?: number;
  injects: { id: string; at: number }[];
  hints: { teamId: string; hintId: string; at: number }[];
  version: number;
};

async function j<T>(r: Response): Promise<T> {
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(body.error ?? String(r.status)), { status: r.status, code: body.error });
  return body as T;
}
const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export const api = {
  createRoom: (o: { lang: string; mode: string; maxTeams: number }) => post("/api/room", o).then((r) => j<{ code: string; hostKey: string }>(r)),
  join: (code: string, nickname: string) => post(`/api/room/${code}/join`, { nickname }).then((r) => j<{ teamId: string; lang: string; mode: string }>(r)),
  state: (code: string, hostKey: string) => fetch(`/api/room/${code}/state?hostKey=${encodeURIComponent(hostKey)}`).then((r) => j<any>(r)),
  control: (code: string, hostKey: string, action: string, payload?: unknown) => post(`/api/room/${code}/control`, { hostKey, action, payload }).then((r) => j<{ control: RoomControl; limited?: boolean }>(r)),
  heartbeat: (code: string, teamId: string, body: unknown) => post(`/api/room/${code}/team/${teamId}`, body).then((r) => j<{ control: RoomControl; limited?: boolean }>(r)),
};

export type TeamSession = { code: string; teamId: string; nickname: string };
export const session = {
  team: (): TeamSession | null => JSON.parse(sessionStorage.getItem("ddkg.team") ?? "null"),
  setTeam: (t: TeamSession | null) => t ? sessionStorage.setItem("ddkg.team", JSON.stringify(t)) : sessionStorage.removeItem("ddkg.team"),
  host: (): { code: string; hostKey: string } | null => JSON.parse(sessionStorage.getItem("ddkg.host") ?? "null"),
  setHost: (h: { code: string; hostKey: string }) => sessionStorage.setItem("ddkg.host", JSON.stringify(h)),
};
