import { describe, it, expect } from "vitest";
import { createRoom, joinRoom, roomState, roomControl, teamHeartbeat, memoryStore, validNick, cleanup } from "./rooms";
const R = (body: unknown, url = "http://x/api") => new Request(url, { method: "POST", body: JSON.stringify(body) });

describe("rooms", () => {
  it("nick filter", () => {
    expect(validNick("Волки")).toBe(true);
    expect(validNick("a")).toBe(false);
    expect(validNick("<script>")).toBe(false);
    expect(validNick("сука team")).toBe(false);
  });
  it("30 parallel heartbeats lose no data", async () => {
    const store = memoryStore();
    const { code, hostKey } = await (await createRoom(R({ mode: "SOLO", maxTeams: 30 }), store)).json();
    expect(code).toMatch(/^[2-9A-HJ-NP-Z]{5}$/);
    const ids: string[] = [];
    for (let i = 0; i < 30; i++) ids.push((await (await joinRoom(R({ nickname: `Team${i}` }), store, code)).json()).teamId);
    expect((await joinRoom(R({ nickname: "extra" }), store, code)).status).toBe(409);
    await Promise.all(ids.map((id, i) => teamHeartbeat(R({ events: [{ t: 1, type: "open" }], state: { foundFlags: [`f${i}`] } }), store, code, id)));
    const st = await (await roomState(new Request(`http://x/api?hostKey=${hostKey}`), store, code)).json();
    expect(st.teams).toHaveLength(30);
    expect(st.teams.every((t: any) => t.events.length === 1 && t.foundFlags.length === 1)).toBe(true);
    expect(st.meta.hostKey).toBeUndefined();
  });
  it("control requires hostKey and bumps version", async () => {
    const store = memoryStore();
    const { code, hostKey } = await (await createRoom(R({}), store)).json();
    expect((await roomControl(R({ hostKey: "nope", action: "pause" }), store, code)).status).toBe(403);
    const c = (await (await roomControl(R({ hostKey, action: "inject", payload: { id: "inject_news" } }), store, code)).json()).control;
    expect(c.version).toBe(2); expect(c.injects[0].id).toBe("inject_news");
  });
  it("cleanup removes rooms older than 24h", async () => {
    const store = memoryStore();
    const { code } = await (await createRoom(R({}), store)).json();
    const meta = await store.get(`rooms/${code}/meta`, { type: "json" });
    await store.setJSON(`rooms/${code}/meta`, { ...meta, createdAt: Date.now() - 25 * 3600e3 });
    expect(await cleanup(store)).toBe(2);
  });
});
