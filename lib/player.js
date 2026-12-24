import { createHash, randomBytes } from "node:crypto";
import { sql } from "./db.js";

const COOKIE = "flushit_player";
const hash = (token) => createHash("sha256").update(token).digest("hex");
export const newToken = () => { const token = randomBytes(32).toString("base64url"); return { token, tokenHash: hash(token) }; };
export const playerCookie = (token) => `${COOKIE}=${token}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`;

export async function currentPlayer(request) {
  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`));
  if (!m) return null;
  const [player] = await sql`SELECT id, name FROM players WHERE token_hash = ${hash(m[1])}`;
  return player || null;
}

// Geeft een nette naam terug, of null als de naam niet kan.
export function cleanName(value) {
  if (typeof value !== "string") return null;
  const name = value.normalize("NFC").replace(/[\p{C}\s]+/gu, " ").trim();
  return [...name].length >= 2 && [...name].length <= 20 ? name : null;
}
export const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
