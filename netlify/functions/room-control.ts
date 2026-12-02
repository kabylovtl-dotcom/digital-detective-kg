import { getStore } from "@netlify/blobs";
const store = () => getStore({ name: "rooms", consistency: "strong" }) as any;
import { roomControl } from "../lib/rooms";
export default async (req: Request, ctx: { params: Record<string, string> }) => roomControl(req, store(), ctx.params.code);
export const config = { path: "/api/room/:code/control", method: "POST" };
