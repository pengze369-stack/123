CREATE TABLE IF NOT EXISTS sync_spaces (
  sync_key_hash TEXT PRIMARY KEY,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
