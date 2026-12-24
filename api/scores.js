import { sql } from "../lib/db.js";
import { currentPlayer, json } from "../lib/player.js";

// Top 10
export async function GET(request) {
  const player = await currentPlayer(request);
  const rows = await sql`SELECT p.id, p.name, s.score FROM scores s JOIN players p ON p.id = s.player_id ORDER BY s.score DESC, s.created_at LIMIT 10`;
  return json(rows.map((r) => ({ name: r.name, score: r.score, me: !!player && String(r.id) === String(player.id) })));
}

// Bewaart enkel de beste score per speler
export async function POST(request) {
  const player = await currentPlayer(request);
  if (!player) return json({ error: "Geef eerst je naam in." }, 401);
  const body = await request.json().catch(() => null);
  const score = body?.score;
  if (!Number.isInteger(score) || score < 0 || score > 10_000_000) return json({ error: "Ongeldige score" }, 400);
  await sql`INSERT INTO scores (player_id, score) VALUES (${player.id}, ${score})
    ON CONFLICT (player_id) DO UPDATE SET score = excluded.score, created_at = now() WHERE excluded.score > scores.score`;
  return json({ ok: true });
}
