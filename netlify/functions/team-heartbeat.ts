import { getStore } from "@netlify/blobs";
const store = () => getStore({ name: "rooms", consistency: "strong" }) as any;
import { teamHeartbeat } from "../lib/rooms";
export default async (req: Request, ctx: { params: Record<string, string> }) => teamHeartbeat(req, store(), ctx.params.code, ctx.params.teamId);
export const config = { path: "/api/room/:code/team/:teamId", method: "POST" };
