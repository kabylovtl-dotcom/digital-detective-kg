// Общая логика комнат. Хранилище абстрагировано: Netlify Blobs в проде, память в dev (vite.config.ts).
export interface Store {
  get(key: string, opts: { type: "json" }): Promise<any>;
  setJSON(key: string, value: unknown): Promise<void>;
  list(opts: { prefix: string }): Promise<{ blobs: { key: string }[] }>;
  delete(key: string): Promise<void>;
}

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // без 0/O/1/I
const BAD = ["хуй", "пизд", "ебат", "ебан", "бля", "сука", "мудак", "fuck", "shit", "bitch", "сигиш", "котоку", "амын"];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const uuid = () => crypto.randomUUID();
const DAY = 24 * 60 * 60 * 1000;

export function validNick(n: unknown): n is string {
  if (typeof n !== "string") return false;
  const s = n.trim();
  if (s.length < 2 || s.length > 20 || !/^[\p{Script=Cyrillic}A-Za-z0-9 _-]+$/u.test(s)) return false;
  const low = s.toLowerCase().replace(/[\s_-]/g, "");
  return !BAD.some((w) => low.includes(w));
}
const codeOk = (c: string) => /^[2-9A-HJ-NP-Z]{5}$/.test(c);

const numArr = (x: unknown) => (Array.isArray(x) && x.length <= 20 && x.every((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 7)) ? (x as number[]) : undefined);
async function body(req: Request) { try { return await req.json(); } catch { return {}; } }

export async function createRoom(req: Request, store: Store) {
  const b = await body(req);
  const mode = b.mode === "SOLO" ? "SOLO" : "TEAM";
  const lang = ["ky", "ru", "en"].includes(b.lang) ? b.lang : "ru";
  const maxTeams = Math.min(mode === "SOLO" ? 30 : 12, Math.max(1, Number(b.maxTeams) || 6));
  let code = "";
  for (let i = 0; i < 10; i++) {
    code = Array.from(crypto.getRandomValues(new Uint8Array(5)), (x) => ALPHABET[x % ALPHABET.length]).join("");
    if (!(await store.get(`rooms/${code}/meta`, { type: "json" }))) break;
  }
  const meta = { code, hostKey: uuid(), createdAt: Date.now(), caseId: "case001", mode, lang, maxTeams };
  await store.setJSON(`rooms/${code}/meta`, meta);
  await store.setJSON(`rooms/${code}/control`, { status: "LOBBY", injects: [], hints: [], version: 1 });
  return json({ code, hostKey: meta.hostKey });
}

export async function joinRoom(req: Request, store: Store, code: string) {
  code = code.toUpperCase();
  if (!codeOk(code)) return json({ error: "code" }, 404);
  const meta = await store.get(`rooms/${code}/meta`, { type: "json" });
  if (!meta) return json({ error: "code" }, 404);
  const b = await body(req);
  if (!validNick(b.nickname)) return json({ error: "nick" }, 400);
  const teams = await store.list({ prefix: `rooms/${code}/teams/` });
  if (teams.blobs.length >= meta.maxTeams) return json({ error: "full" }, 409);
  const teamId = uuid();
  const now = Date.now();
  await store.setJSON(`rooms/${code}/teams/${teamId}`, {
    teamId, nickname: b.nickname.trim(), joinedAt: now, lastSeen: 0, currentNode: "1",
    openedEvidence: [], foundFlags: [], wrongFlags: [], links: [], vars: {}, decisions: [], events: [],
  });
  return json({ teamId, lang: meta.lang, mode: meta.mode });
}

async function hostAuth(store: Store, code: string, key: unknown) {
  if (!codeOk(code)) return null;
  const meta = await store.get(`rooms/${code}/meta`, { type: "json" });
  return meta && typeof key === "string" && key === meta.hostKey ? meta : null;
}

export async function roomState(req: Request, store: Store, code: string) {
  const url = new URL(req.url);
  const meta = await hostAuth(store, code, url.searchParams.get("hostKey"));
  if (!meta) return json({ error: "auth" }, 403);
  const control = await store.get(`rooms/${code}/control`, { type: "json" });
  const list = await store.list({ prefix: `rooms/${code}/teams/` });
  const teams = (await Promise.all(list.blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
  const { hostKey: _h, ...pub } = meta;
  return json({ meta: pub, control, teams, now: Date.now() });
}

const ACTIONS = ["start", "pretest", "pause", "resume", "hint", "inject", "posttest", "debrief", "end"];
const INJECTS = ["inject_news", "inject_friend_scammed", "inject_teacher"];
const HINTS = ["official", "timur", "circle", "link", "adult"];

export async function roomControl(req: Request, store: Store, code: string) {
  const b = await body(req);
  if (!(await hostAuth(store, code, b.hostKey))) return json({ error: "auth" }, 403);
  if (!ACTIONS.includes(b.action)) return json({ error: "action" }, 400);
  const c = await store.get(`rooms/${code}/control`, { type: "json" });
  const now = Date.now();
  switch (b.action) {
    case "start": c.status = "PLAYING"; c.startedAt ??= now; break;
    case "pretest": c.status = "PRETEST"; break;
    case "pause": c.status = "PAUSED"; break;
    case "resume": c.status = "PLAYING"; break;
    case "posttest": c.status = "POSTTEST"; break;
    case "debrief": c.status = "DEBRIEF"; break;
    case "end": c.status = "ENDED"; break;
    case "inject": if (!INJECTS.includes(b.payload?.id)) return json({ error: "inject" }, 400); c.injects.push({ id: b.payload.id, at: now }); break;
    case "hint": if (!HINTS.includes(b.payload?.hintId) || typeof b.payload?.teamId !== "string") return json({ error: "hint" }, 400);
      c.hints.push({ teamId: b.payload.teamId, hintId: b.payload.hintId, at: now }); break;
  }
  c.version++;
  await store.setJSON(`rooms/${code}/control`, c);
  return json({ control: c });
}

/** Heartbeat: команда пишет ТОЛЬКО в свой ключ. */
export async function teamHeartbeat(req: Request, store: Store, code: string, teamId: string) {
  if (!codeOk(code) || !/^[0-9a-f-]{36}$/.test(teamId)) return json({ error: "bad" }, 400);
  const key = `rooms/${code}/teams/${teamId}`;
  const team = await store.get(key, { type: "json" });
  if (!team) return json({ error: "team" }, 404);
  const now = Date.now();
  if (now - team.lastSeen < 1000) {
    const control = await store.get(`rooms/${code}/control`, { type: "json" });
    return json({ control, limited: true }, 200);
  }
  const b = await body(req);
  const st = b.state && typeof b.state === "object" ? b.state : {};
  const arr = (x: unknown, n: number) => (Array.isArray(x) ? x.slice(0, n) : []);
  const events = arr(b.events, 100).filter((e: any) => e && typeof e.type === "string").map((e: any) => ({ t: Number(e.t) || 0, type: String(e.type).slice(0, 20), payload: e.payload, at: now }));
  const allEvents = [...team.events, ...events];
  const counts = { ...(team.eventCounts ?? {}) };
  for (const e of allEvents.slice(0, Math.max(0, allEvents.length - 200))) counts[e.type] = (counts[e.type] ?? 0) + 1;
  const next = {
    ...team, lastSeen: now,
    currentNode: String(st.currentNode ?? team.currentNode).slice(0, 20),
    openedEvidence: arr(st.openedEvidence, 50), foundFlags: arr(st.foundFlags, 60), wrongFlags: arr(st.wrongFlags, 100),
    links: arr(st.links, 40), vars: typeof st.vars === "object" && st.vars ? st.vars : {}, decisions: arr(st.decisions, 60),
    ending: typeof st.ending === "string" ? st.ending : undefined,
    finalActions: Array.isArray(st.finalActions) ? st.finalActions.slice(0, 3).map((x: unknown) => String(x).slice(0, 200)) : team.finalActions,
    preTest: numArr(st.preTest) ?? team.preTest, postTest: numArr(st.postTest) ?? team.postTest,
    lastActionAt: Number(st.lastActionAt) || 0, elapsed: Number(st.elapsed) || 0,
    events: allEvents.slice(-200), eventCounts: counts,
  };
  await store.setJSON(key, next);
  const control = await store.get(`rooms/${code}/control`, { type: "json" });
  return json({ control });
}

/** Удаление комнат старше 24 ч. */
export async function cleanup(store: Store) {
  const metas = await store.list({ prefix: "rooms/" });
  const now = Date.now(); let removed = 0;
  const old = new Set<string>();
  for (const b of metas.blobs) if (b.key.endsWith("/meta")) {
    const m = await store.get(b.key, { type: "json" });
    if (!m || now - m.createdAt > DAY) old.add(b.key.split("/")[1]);
  }
  for (const b of metas.blobs) if (old.has(b.key.split("/")[1])) { await store.delete(b.key); removed++; }
  return removed;
}

export function memoryStore(): Store {
  const m = new Map<string, string>();
  return {
    async get(k) { const v = m.get(k); return v ? JSON.parse(v) : null; },
    async setJSON(k, v) { m.set(k, JSON.stringify(v)); },
    async list({ prefix }) { return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
    async delete(k) { m.delete(k); },
  };
}
