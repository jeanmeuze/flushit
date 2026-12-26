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
  `CREATE INDEX IF NOT EXISTS idx_scores_top ON scores (score DESC, created_at)`,
];
