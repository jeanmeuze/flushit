import { sql } from "../lib/db.js";
import { cleanName, currentPlayer, json, newToken, playerCookie } from "../lib/player.js";

export async function GET(request) {
  const player = await currentPlayer(request);
  return json({ name: player?.name ?? null });
}

// Eerste bezoek: speler aanmaken. Daarna: naam wijzigen.
export async function POST(request) {
  const body = await request.json().catch(() => null);
  const name = cleanName(body?.name);
  if (!name) return json({ error: "Kies een naam van 2 tot 20 tekens." }, 400);
  const player = await currentPlayer(request);
  if (player) {
    await sql`UPDATE players SET name = ${name} WHERE id = ${player.id}`;
    return json({ name });
  }
  const { token, tokenHash } = newToken();
  await sql`INSERT INTO players (token_hash, name) VALUES (${tokenHash}, ${name})`;
  return json({ name }, 201, { "Set-Cookie": playerCookie(token) });
}
