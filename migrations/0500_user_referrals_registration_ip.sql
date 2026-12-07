-- Happy Mall user-management referral attribution and registration IP.
-- Existing users receive unique invite codes; historical inviter relationships are not inferred.

ALTER TABLE "user"
  ADD COLUMN IF NOT EXISTS registration_ip INET,
  ADD COLUMN IF NOT EXISTS referral_code TEXT,
  ADD COLUMN IF NOT EXISTS inviter_id TEXT,
  ADD COLUMN IF NOT EXISTS invite_code_used TEXT,
  ADD COLUMN IF NOT EXISTS registration_source TEXT NOT NULL DEFAULT 'unknown';

UPDATE "user"
SET referral_code = upper(substr(md5(id || ':' || clock_timestamp()::text || random()::text), 1, 16))
WHERE referral_code IS NULL OR btrim(referral_code) = '';

ALTER TABLE "user" ALTER COLUMN referral_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS user_referral_code_unique_idx ON "user" (upper(referral_code));
CREATE INDEX IF NOT EXISTS user_registration_ip_idx ON "user" (registration_ip) WHERE registration_ip IS NOT NULL;
CREATE INDEX IF NOT EXISTS user_inviter_created_idx ON "user" (inviter_id, "createdAt" DESC) WHERE inviter_id IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_inviter_id_fkey' AND conrelid = '"user"'::regclass) THEN
    ALTER TABLE "user" ADD CONSTRAINT user_inviter_id_fkey FOREIGN KEY (inviter_id) REFERENCES "user"(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_inviter_not_self_check' AND conrelid = '"user"'::regclass) THEN
    ALTER TABLE "user" ADD CONSTRAINT user_inviter_not_self_check CHECK (inviter_id IS NULL OR inviter_id <> id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_registration_source_check' AND conrelid = '"user"'::regclass) THEN
    ALTER TABLE "user" ADD CONSTRAINT user_registration_source_check CHECK (registration_source IN ('unknown', 'organic', 'referral'));
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION happy_mall_prepare_user_referral()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE resolved_inviter_id TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.referral_code IS NULL OR btrim(NEW.referral_code) = '' THEN
      NEW.referral_code := upper(substr(md5(NEW.id || ':' || clock_timestamp()::text || random()::text), 1, 16));
    END IF;
    IF NEW.invite_code_used IS NULL OR btrim(NEW.invite_code_used) = '' THEN
      NEW.invite_code_used := NULL;
      NEW.inviter_id := NULL;
      NEW.registration_source := 'organic';
    ELSE
      NEW.invite_code_used := upper(btrim(NEW.invite_code_used));
      SELECT id INTO resolved_inviter_id FROM "user" WHERE upper(referral_code) = NEW.invite_code_used LIMIT 1;
      IF resolved_inviter_id IS NULL THEN
        RAISE EXCEPTION 'Invalid invitation code' USING ERRCODE = '23514';
      END IF;
      IF resolved_inviter_id = NEW.id THEN
        RAISE EXCEPTION 'A user cannot invite themselves' USING ERRCODE = '23514';
      END IF;
      NEW.inviter_id := resolved_inviter_id;
      NEW.registration_source := 'referral';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.referral_code IS DISTINCT FROM OLD.referral_code
     OR NEW.inviter_id IS DISTINCT FROM OLD.inviter_id
     OR NEW.invite_code_used IS DISTINCT FROM OLD.invite_code_used
     OR NEW.registration_source IS DISTINCT FROM OLD.registration_source THEN
    RAISE EXCEPTION 'Referral attribution and referral codes are immutable' USING ERRCODE = '23514';
  END IF;
  IF OLD.registration_ip IS NOT NULL AND NEW.registration_ip IS DISTINCT FROM OLD.registration_ip THEN
    RAISE EXCEPTION 'Registration IP is immutable once captured' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_referral_attribution_lock ON "user";
CREATE TRIGGER user_referral_attribution_lock
  BEFORE INSERT OR UPDATE OF referral_code, inviter_id, invite_code_used, registration_source, registration_ip
  ON "user" FOR EACH ROW EXECUTE FUNCTION happy_mall_prepare_user_referral();

CREATE OR REPLACE FUNCTION happy_mall_capture_registration_ip()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parsed_ip INET;
BEGIN
  IF NEW."ipAddress" IS NOT NULL AND btrim(NEW."ipAddress") <> '' THEN
    BEGIN
      parsed_ip := NEW."ipAddress"::INET;
    EXCEPTION WHEN invalid_text_representation THEN
      parsed_ip := NULL;
    END;
    IF parsed_ip IS NOT NULL THEN
      UPDATE "user" SET registration_ip = parsed_ip
      WHERE id = NEW."userId" AND registration_ip IS NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS session_capture_registration_ip ON "session";
CREATE TRIGGER session_capture_registration_ip
  AFTER INSERT ON "session" FOR EACH ROW EXECUTE FUNCTION happy_mall_capture_registration_ip();
