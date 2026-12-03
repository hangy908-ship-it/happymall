CREATE TABLE IF NOT EXISTS admin_bootstrap_uses (
  token_hash TEXT PRIMARY KEY,
  used_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
