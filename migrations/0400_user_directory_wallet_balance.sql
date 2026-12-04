-- Happy Mall user directory and unified USDT wallet balance base.
-- This is data infrastructure for the user list only; it does not add a funds admin module.

ALTER TABLE "user"
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'normal';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'user_account_status_check'
      AND conrelid = '"user"'::regclass
  ) THEN
    ALTER TABLE "user"
      ADD CONSTRAINT user_account_status_check
      CHECK (account_status IN ('normal', 'frozen', 'restricted'));
  END IF;
END;
$$;

CREATE TABLE IF NOT EXISTS wallet_accounts (
  user_id TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE RESTRICT,
  currency TEXT NOT NULL DEFAULT 'USDT' CHECK (currency = 'USDT'),
  balance NUMERIC(20, 6) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wallet_ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES wallet_accounts(user_id) ON DELETE RESTRICT,
  currency TEXT NOT NULL DEFAULT 'USDT' CHECK (currency = 'USDT'),
  entry_type TEXT NOT NULL,
  amount NUMERIC(20, 6) NOT NULL CHECK (amount <> 0),
  balance_before NUMERIC(20, 6) NOT NULL,
  balance_after NUMERIC(20, 6) NOT NULL,
  related_type TEXT,
  related_id TEXT,
  idempotency_key TEXT UNIQUE,
  note TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wallet_ledger_user_created_idx
  ON wallet_ledger(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS wallet_ledger_type_created_idx
  ON wallet_ledger(entry_type, created_at DESC);

INSERT INTO wallet_accounts(user_id)
SELECT id FROM "user"
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION happy_mall_create_wallet_account()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO wallet_accounts(user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_create_wallet_account ON "user";
CREATE TRIGGER user_create_wallet_account
  AFTER INSERT ON "user"
  FOR EACH ROW EXECUTE FUNCTION happy_mall_create_wallet_account();

CREATE OR REPLACE FUNCTION happy_mall_apply_wallet_ledger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  current_balance NUMERIC(20, 6);
  next_balance NUMERIC(20, 6);
BEGIN
  SELECT balance INTO current_balance
  FROM wallet_accounts
  WHERE user_id = NEW.user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet account not found for user %', NEW.user_id
      USING ERRCODE = '23503';
  END IF;

  next_balance := current_balance + NEW.amount;
  IF next_balance < 0 THEN
    RAISE EXCEPTION 'Insufficient wallet balance'
      USING ERRCODE = '23514';
  END IF;

  NEW.balance_before := current_balance;
  NEW.balance_after := next_balance;

  UPDATE wallet_accounts
  SET balance = next_balance, updated_at = now()
  WHERE user_id = NEW.user_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS wallet_ledger_apply_balance ON wallet_ledger;
CREATE TRIGGER wallet_ledger_apply_balance
  BEFORE INSERT ON wallet_ledger
  FOR EACH ROW EXECUTE FUNCTION happy_mall_apply_wallet_ledger();

CREATE OR REPLACE FUNCTION happy_mall_prevent_wallet_ledger_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Wallet ledger is append-only'
    USING ERRCODE = '23514';
END;
$$;

DROP TRIGGER IF EXISTS wallet_ledger_immutable ON wallet_ledger;
CREATE TRIGGER wallet_ledger_immutable
  BEFORE UPDATE OR DELETE ON wallet_ledger
  FOR EACH ROW EXECUTE FUNCTION happy_mall_prevent_wallet_ledger_mutation();
