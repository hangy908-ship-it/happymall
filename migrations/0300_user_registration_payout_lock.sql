-- Happy Mall: immutable registration identity and first payout binding.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS phone TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS user_email_normalized_unique_idx
  ON "user" (lower(btrim(email)));
CREATE UNIQUE INDEX IF NOT EXISTS user_phone_unique_idx
  ON "user" (phone)
  WHERE phone IS NOT NULL;

CREATE OR REPLACE FUNCTION happy_mall_lock_registration_identity()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.email := lower(btrim(NEW.email));
    NEW.phone := regexp_replace(coalesce(NEW.phone, ''), '[[:space:]().-]', '', 'g');
    IF NEW.phone !~ '^\+[1-9][0-9]{6,14}$' THEN
      RAISE EXCEPTION 'A valid international phone number is required'
        USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.email IS DISTINCT FROM OLD.email
     OR NEW.phone IS DISTINCT FROM OLD.phone THEN
    RAISE EXCEPTION 'Registration email and phone are locked after registration'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_registration_identity_lock ON "user";
CREATE TRIGGER user_registration_identity_lock
  BEFORE INSERT OR UPDATE OF email, phone ON "user"
  FOR EACH ROW EXECUTE FUNCTION happy_mall_lock_registration_identity();

CREATE TABLE IF NOT EXISTS payout_options (
  id TEXT PRIMARY KEY,
  method TEXT NOT NULL CHECK (method IN ('bank', 'wallet', 'crypto')),
  code TEXT NOT NULL,
  display_name TEXT NOT NULL,
  asset_code TEXT,
  network_code TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT payout_options_method_code_unique UNIQUE (method, code),
  CONSTRAINT payout_options_shape_check CHECK (
    (method IN ('bank', 'wallet') AND asset_code IS NULL AND network_code IS NULL)
    OR
    (method = 'crypto' AND asset_code IS NOT NULL AND network_code IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS payout_options_enabled_sort_idx
  ON payout_options (method, enabled, sort_order, display_name);

CREATE TABLE IF NOT EXISTS user_payout_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE RESTRICT,
  method TEXT NOT NULL CHECK (method IN ('bank', 'wallet', 'crypto')),
  option_id TEXT NOT NULL REFERENCES payout_options(id) ON DELETE RESTRICT,
  holder_name_ciphertext TEXT NOT NULL,
  payload_ciphertext TEXT NOT NULL,
  account_fingerprint TEXT NOT NULL UNIQUE,
  masked_account TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_payout_profiles_created_idx
  ON user_payout_profiles (created_at DESC);

CREATE TABLE IF NOT EXISTS user_payout_profile_events (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES user_payout_profiles(id) ON DELETE RESTRICT,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('bound')),
  actor_type TEXT NOT NULL CHECK (actor_type IN ('user', 'admin', 'system')),
  actor_user_id TEXT,
  details_ciphertext TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_payout_events_user_created_idx
  ON user_payout_profile_events (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION happy_mall_prevent_payout_profile_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Payout binding records are immutable'
    USING ERRCODE = '23514';
END;
$$;

DROP TRIGGER IF EXISTS user_payout_profiles_immutable ON user_payout_profiles;
CREATE TRIGGER user_payout_profiles_immutable
  BEFORE UPDATE OR DELETE ON user_payout_profiles
  FOR EACH ROW EXECUTE FUNCTION happy_mall_prevent_payout_profile_mutation();

DROP TRIGGER IF EXISTS user_payout_profile_events_immutable ON user_payout_profile_events;
CREATE TRIGGER user_payout_profile_events_immutable
  BEFORE UPDATE OR DELETE ON user_payout_profile_events
  FOR EACH ROW EXECUTE FUNCTION happy_mall_prevent_payout_profile_mutation();
