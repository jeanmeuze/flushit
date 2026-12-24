import { neon } from "@neondatabase/serverless";

let client;
// Lokaal en in de tests vervangen we Neon door een ingebouwde Postgres.
export const useSql = (fn) => { client = fn; };
export function sql(strings, ...values) {
  client ??= neon(process.env.DATABASE_URL);
  return client(strings, ...values);
}
