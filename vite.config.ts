import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { createRoom, joinRoom, roomState, roomControl, teamHeartbeat, memoryStore } from "./netlify/lib/rooms";

/** Dev: те же обработчики, что и в Netlify Functions, но с хранилищем в памяти. */
function devApi(): Plugin {
  const store = memoryStore();
  return {
    name: "dev-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();
        const chunks: Buffer[] = [];
        for await (const ch of req) chunks.push(ch as Buffer);
        const request = new Request(`http://localhost${req.url}`, { method: req.method, headers: { "content-type": "application/json" }, body: req.method === "GET" ? undefined : Buffer.concat(chunks) });
        const p = new URL(request.url).pathname.split("/").filter(Boolean); // api room CODE ...
        let r: Response;
        if (p.length === 2 && req.method === "POST") r = await createRoom(request, store);
        else if (p[3] === "join") r = await joinRoom(request, store, p[2]);
        else if (p[3] === "state") r = await roomState(request, store, p[2]);
        else if (p[3] === "control") r = await roomControl(request, store, p[2]);
        else if (p[3] === "team") r = await teamHeartbeat(request, store, p[2], p[4]);
        else r = new Response("{}", { status: 404 });
        res.statusCode = r.status; res.setHeader("content-type", "application/json"); res.end(await r.text());
      });
    },
  };
}

export default defineConfig({
  base: process.env.BASE ?? "/",
  plugins: [react(), devApi()],
  build: { target: "es2020", chunkSizeWarningLimit: 300 },
  test: { include: ["src/**/*.test.ts", "netlify/**/*.test.ts"] },
} as any);
