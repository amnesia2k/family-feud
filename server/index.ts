import { createServer } from "node:http";
import { openDb } from "./db.ts";
import { createApi } from "./http.ts";
import { PackStore } from "./packs.ts";
import { RoomManager } from "./rooms.ts";
import { attachSockets } from "./socket.ts";

// One Node process serves the Next.js pages, the JSON API, and Socket.IO.

const port = Number(process.env.PORT ?? 3000);
const hostname = process.env.HOST ?? "0.0.0.0";
if (process.argv.includes("--production")) (process.env as Record<string, string>).NODE_ENV = "production";
const dev = process.env.NODE_ENV !== "production";
// Imported after NODE_ENV is settled so Next picks the right mode.
const { default: next } = await import("next");

const db = openDb();
const rooms = new RoomManager(db);
const packs = new PackStore(db);
const handleApi = createApi(rooms, packs);

const httpServer = createServer();
const app = next({ dev, hostname: "localhost", port, httpServer });
const handle = app.getRequestHandler();

await app.prepare();

httpServer.on("request", async (req, res) => {
  try {
    if (req.url === "/healthz") {
      res.setHeader("Content-Type", "text/plain");
      res.end("ok");
      return;
    }
    if (await handleApi(req, res)) return;
    await handle(req, res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.statusCode = 500;
    res.end("Server error");
  }
});

attachSockets(httpServer, rooms);
rooms.resumeTimers();
setInterval(() => rooms.pruneActions(), 3600_000).unref();

httpServer.listen(port, hostname, () => {
  console.log(`> Family Feud ready on http://localhost:${port} (${dev ? "development" : "production"})`);
});

const shutdown = () => {
  httpServer.close();
  db.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
