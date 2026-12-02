import { getStore } from "@netlify/blobs";
const store = () => getStore({ name: "rooms", consistency: "strong" }) as any;
import { cleanup } from "../lib/rooms";
export default async () => { await cleanup(store()); };
export const config = { schedule: "@hourly" };
