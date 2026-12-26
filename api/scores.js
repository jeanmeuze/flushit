import { sql } from "../lib/db.js";
import { currentPlayer, json } from "../lib/player.js";

const PLATFORMS = ["pc", "mobile"];

// De 10 beste scores ooit per platform; een speler kan er meermaals in staan
export async function GET(request) {
  const player = await currentPlayer(request);
  const boards = await Promise.all(PLATFORMS.map(async (platform) => {
    const rows = await sql`SELECT p.id, p.name, s.score FROM scores s JOIN players p ON p.id = s.player_id WHERE s.platform = ${platform} ORDER BY s.score DESC, s.created_at LIMIT 10`;
    return [platform, rows.map((r) => ({ name: r.name, score: r.score, me: !!player && String(r.id) === String(player.id) }))];
  }));
  return json(Object.fromEntries(boards));
}

// Bewaart elke gespeelde score
export async function POST(request) {
  const player = await currentPlayer(request);
  if (!player) return json({ error: "Geef eerst je naam in." }, 401);
  const body = await request.json().catch(() => null);
  const score = body?.score, platform = body?.platform;
  if (!Number.isInteger(score) || score < 0 || score > 10_000_000) return json({ error: "Ongeldige score" }, 400);
  if (!PLATFORMS.includes(platform)) return json({ error: "Ongeldig platform" }, 400);
  await sql`INSERT INTO scores (player_id, score, platform) VALUES (${player.id}, ${score}, ${platform})`;
  return json({ ok: true });
}
