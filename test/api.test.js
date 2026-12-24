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
const top = async (cookie) => (await scores.GET(req(undefined, cookie))).json();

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
test("enkel de beste score telt en de eigen rij is gemarkeerd", async () => {
  const a = await join("Anna"), b = await join("Bram");
  for (const score of [500, 200]) assert.equal((await scores.POST(req({ score }, a))).status, 200);
  await scores.POST(req({ score: 900 }, b));
  assert.deepEqual(await top(a), [{ name: "Bram", score: 900, me: false }, { name: "Anna", score: 500, me: true }]);
  await scores.POST(req({ score: 1000 }, a));
  assert.equal((await top(a))[0].score, 1000);
});
test("score zonder naam of met onzin wordt geweigerd", async () => {
  assert.equal((await scores.POST(req({ score: 5 }))).status, 401);
  assert.equal((await scores.POST(req({ score: 5 }, "flushit_player=" + "x".repeat(43)))).status, 401);
  const c = await join("Cis");
  for (const score of [-1, 1.5, "5", null, 10_000_001]) assert.equal((await scores.POST(req({ score }, c))).status, 400);
});
test("de top is beperkt tot 10", async () => {
  for (let i = 0; i < 12; i++) await scores.POST(req({ score: 2000 + i }, await join("Speler " + i)));
  const rows = await top();
  assert.equal(rows.length, 10); assert.equal(rows[0].score, 2011);
});
