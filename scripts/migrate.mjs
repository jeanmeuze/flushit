import { neon } from "@neondatabase/serverless";
import { SCHEMA } from "../lib/schema.js";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) console.warn("Geen DATABASE_URL: tabellen niet aangemaakt. Koppel Neon en deploy opnieuw.");
else {
  const sql = neon(url);
  for (const statement of SCHEMA) await sql.query(statement);
  console.log("Databasetabellen staan klaar.");
}
