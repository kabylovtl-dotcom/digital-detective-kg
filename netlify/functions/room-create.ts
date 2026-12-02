import { getStore } from "@netlify/blobs";
const store = () => getStore({ name: "rooms", consistency: "strong" }) as any;
import { createRoom } from "../lib/rooms";
export default async (req: Request) => req.method === "POST" ? createRoom(req, store()) : new Response(null, { status: 405 });
export const config = { path: "/api/room" };
