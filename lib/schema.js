// Elke opdracht kan veilig opnieuw draaien (bij elke build).
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS players (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS scores (
    id BIGINT GENERATED ALWAYS AS IDENTITY CONSTRAINT scores_id_pkey PRIMARY KEY,
    player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    score INTEGER NOT NULL CHECK (score >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  // Bestaande databases: vroeger was player_id de sleutel (één score per speler). Bestaande scores blijven staan.
  `ALTER TABLE scores DROP CONSTRAINT IF EXISTS scores_pkey`,
  `ALTER TABLE scores ADD COLUMN IF NOT EXISTS id BIGINT GENERATED ALWAYS AS IDENTITY CONSTRAINT scores_id_pkey PRIMARY KEY`,
  // Apart bord voor PC en mobiel. Van oude scores is het toestel niet bekend: die van Jan zijn op PC gespeeld, de rest telt als mobiel.
  // Raakt alleen rijen zonder platform, dus een volgende build verplaatst niets meer.
  `ALTER TABLE scores ADD COLUMN IF NOT EXISTS platform TEXT CONSTRAINT scores_platform_check CHECK (platform IN ('pc', 'mobile'))`,
  `UPDATE scores s SET platform = CASE WHEN lower(p.name) = 'jan' THEN 'pc' ELSE 'mobile' END FROM players p WHERE p.id = s.player_id AND s.platform IS NULL`,
  // Standaardwaarde: de vorige versie van de site kan tijdens een deploy nog scores zonder platform insturen.
  `ALTER TABLE scores ALTER COLUMN platform SET DEFAULT 'mobile', ALTER COLUMN platform SET NOT NULL`,
  `DROP INDEX IF EXISTS idx_scores_top`,
  `CREATE INDEX IF NOT EXISTS idx_scores_platform_top ON scores (platform, score DESC, created_at)`,
];
