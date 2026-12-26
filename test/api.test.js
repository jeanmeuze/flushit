import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { useSql } from "../lib/db.js";
import { SCHEMA } from "../lib/schema.js";
import * as player from "../api/player.js";
import * as scores from "../api/scores.js";

const db = new PGlite();
for (let i = 0; i < 2; i++) for (const s of SCHEMA) await db.exec(s); // twee keer: moet herhaalbaar zijn
useSql(async (s, ...v) => (await db.sql(s, ...v)).rows);

const req = (body, cookie) => new Request("http://localhost/api", { method: body === undefined ? "GET" : "POST", headers: cookie ? { cookie } : {}, body: body === undefined ? undefined : JSON.stringify(body) });
const join = async (name) => { const r = await player.POST(req({ name })); assert.equal(r.status, 201); return r.headers.get("set-cookie").split(";")[0]; };
const boards = async (cookie) => (await scores.GET(req(undefined, cookie))).json();
const top = async (cookie) => (await boards(cookie)).pc;

test("nieuwe speler geeft naam in en wordt daarna herkend", async () => {
  assert.deepEqual(await (await player.GET(req())).json(), { name: null });
  const c = await join("  Drupke   Jan ");
  assert.deepEqual(await (await player.GET(req(undefined, c))).json(), { name: "Drupke Jan" });
  const r = await player.POST(req({ name: "Plopper" }, c));
  assert.equal(r.status, 200);
  assert.deepEqual(await (await player.GET(req(undefined, c))).json(), { name: "Plopper" });
});
test("ongeldige namen worden geweigerd", async () => {
  for (const name of ["", "a", "   ", "x".repeat(21), 5, null]) assert.equal((await player.POST(req({ name }))).status, 400);
});
test("elke score telt en alle eigen rijen zijn gemarkeerd", async () => {
  const a = await join("Anna"), b = await join("Bram");
  for (const score of [500, 200]) assert.equal((await scores.POST(req({ score, platform: "pc" }, a))).status, 200);
  await scores.POST(req({ score: 900, platform: "pc" }, b));
  assert.deepEqual(await top(a), [{ name: "Bram", score: 900, me: false }, { name: "Anna", score: 500, me: true }, { name: "Anna", score: 200, me: true }]);
});
test("een speler met de 10 beste scores staat 10 keer op het bord", async () => {
  const c = await join("Kampioen");
  for (let i = 0; i < 11; i++) await scores.POST(req({ score: 1000 + i, platform: "pc" }, c));
  const rows = await top(c);
  assert.deepEqual(rows.map((r) => r.score), [1010, 1009, 1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001]);
  assert.ok(rows.every((r) => r.name === "Kampioen" && r.me));
});
test("een database met één score per speler wordt bijgewerkt zonder scores te verliezen", async () => {
  const old = new PGlite();
  await old.exec(`CREATE TABLE players (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, name TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE scores (player_id BIGINT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE, score INTEGER NOT NULL CHECK (score >= 0), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    INSERT INTO players (token_hash, name) VALUES ('a', 'Anna'), ('b', 'Bram');
    INSERT INTO scores (player_id, score) VALUES (1, 500), (2, 900);`);
  for (let i = 0; i < 2; i++) for (const s of SCHEMA) await old.exec(s);
  await old.exec("INSERT INTO scores (player_id, score) VALUES (1, 700)");
  assert.deepEqual((await old.query("SELECT player_id, score FROM scores ORDER BY score")).rows, [{ player_id: 1, score: 500 }, { player_id: 1, score: 700 }, { player_id: 2, score: 900 }]);
});
test("PC en mobiel hebben elk hun eigen bord", async () => {
  const c = await join("Mobieltje");
  assert.equal((await scores.POST(req({ score: 9000, platform: "mobile" }, c))).status, 200);
  const b = await boards(c);
  assert.deepEqual(b.mobile, [{ name: "Mobieltje", score: 9000, me: true }]);
  assert.ok(b.pc.length && b.pc.every((r) => r.name !== "Mobieltje"));
  for (const platform of [undefined, "tv", null]) assert.equal((await scores.POST(req({ score: 5, platform }, c))).status, 400);
});
test("oude scores van Jan gaan eenmalig naar PC, de rest naar mobiel", async () => {
  const old = new PGlite();
  for (const s of SCHEMA.filter((s) => !s.includes("platform"))) await old.exec(s);
  await old.exec(`INSERT INTO players (token_hash, name) VALUES ('a', 'Jan'), ('b', 'Luigi'), ('c', 'jan'), ('d', 'Janneke');
    INSERT INTO scores (player_id, score) VALUES (1, 1), (1, 2), (2, 3), (3, 4), (4, 5);`);
  for (const s of SCHEMA) await old.exec(s);
  await old.exec("INSERT INTO scores (player_id, score, platform) VALUES (1, 6, 'mobile')");
  for (const s of SCHEMA) await old.exec(s); // volgende build: nieuwe mobiele score van Jan blijft mobiel
  assert.deepEqual((await old.query("SELECT platform FROM scores ORDER BY score")).rows.map((r) => r.platform), ["pc", "pc", "mobile", "pc", "mobile", "mobile"]);
});
test("score zonder naam of met onzin wordt geweigerd", async () => {
  assert.equal((await scores.POST(req({ score: 5 }))).status, 401);
  assert.equal((await scores.POST(req({ score: 5 }, "flushit_player=" + "x".repeat(43)))).status, 401);
  const c = await join("Cis");
  for (const score of [-1, 1.5, "5", null, 10_000_001]) assert.equal((await scores.POST(req({ score, platform: "pc" }, c))).status, 400);
});
test("de top is beperkt tot 10", async () => {
  for (let i = 0; i < 12; i++) await scores.POST(req({ score: 2000 + i, platform: "pc" }, await join("Speler " + i)));
  const rows = await top();
  assert.equal(rows.length, 10); assert.equal(rows[0].score, 2011);
});
