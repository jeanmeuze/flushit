// Lokale server met een tijdelijke Postgres in het geheugen: geen Neon of Vercel nodig.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { useSql } from "../lib/db.js";
import { SCHEMA } from "../lib/schema.js";
import * as player from "../api/player.js";
import * as scores from "../api/scores.js";

const db = new PGlite();
for (const statement of SCHEMA) await db.exec(statement);
useSql(async (s, ...v) => (await db.sql(s, ...v)).rows);

const routes = { "/api/player": player, "/api/scores": scores };
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const root = path.resolve("public"), port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    if (routes[url.pathname]) {
      const handler = routes[url.pathname][req.method];
      if (!handler) return res.writeHead(405).end();
      const chunks = []; for await (const c of req) chunks.push(c);
      const r = await handler(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
      return res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
    }
    const file = path.join(root, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep)) return res.writeHead(404).end();
    const data = await readFile(file).catch(() => null);
    if (!data) return res.writeHead(404).end("Niet gevonden");
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(data);
  } catch (e) { console.error(e); res.writeHead(500).end(); }
}).listen(port, () => console.log(`Speel op http://localhost:${port}`));
