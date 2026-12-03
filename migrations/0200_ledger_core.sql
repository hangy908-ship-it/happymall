-- Happy Mall ledger foundation.
-- All monetary values are exact NUMERIC; balances are derived from immutable,
-- balanced journal entries. Application code must post entries in one DB transaction.

CREATE TABLE IF NOT EXISTS ledger_accounts (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  account_code TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN (
    'user_available', 'user_held', 'platform_clearing',
    'platform_revenue', 'platform_expense', 'platform_liability'
  )),
  asset_code TEXT NOT NULL CHECK (asset_code ~ '^[A-Z0-9]{2,12}$'),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (
    (account_type IN ('user_available', 'user_held') AND owner_user_id IS NOT NULL)
    OR
    (account_type NOT IN ('user_available', 'user_held') AND owner_user_id IS NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS ledger_user_account_unique
  ON ledger_accounts(owner_user_id, account_type, asset_code)
  WHERE owner_user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ledger_platform_account_unique
  ON ledger_accounts(account_code, asset_code)
  WHERE owner_user_id IS NULL;

CREATE INDEX IF NOT EXISTS ledger_accounts_owner_idx
  ON ledger_accounts(owner_user_id, asset_code)
  WHERE owner_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS ledger_transactions (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN (
    'deposit', 'withdrawal_hold', 'withdrawal_release', 'withdrawal_paid',
    'game_debit', 'game_credit', 'giftcard_redeem', 'points_exchange',
    'reward', 'commission', 'manual_adjustment', 'reversal'
  )),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'posted', 'voided')),
  asset_code TEXT NOT NULL CHECK (asset_code ~ '^[A-Z0-9]{2,12}$'),
  reference_type TEXT NULL,
  reference_id TEXT NULL,
  description TEXT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  posted_at TIMESTAMPTZ NULL,
  CHECK ((status = 'posted' AND posted_at IS NOT NULL) OR status <> 'posted')
);

CREATE INDEX IF NOT EXISTS ledger_transactions_reference_idx
  ON ledger_transactions(reference_type, reference_id)
  WHERE reference_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ledger_transactions_created_idx
  ON ledger_transactions(created_at DESC);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id BIGSERIAL PRIMARY KEY,
  transaction_id TEXT NOT NULL REFERENCES ledger_transactions(id) ON DELETE RESTRICT,
  account_id TEXT NOT NULL REFERENCES ledger_accounts(id) ON DELETE RESTRICT,
  asset_code TEXT NOT NULL CHECK (asset_code ~ '^[A-Z0-9]{2,12}$'),
  entry_side TEXT NOT NULL CHECK (entry_side IN ('debit', 'credit')),
  amount NUMERIC(36,18) NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ledger_entries_transaction_idx
  ON ledger_entries(transaction_id);

CREATE INDEX IF NOT EXISTS ledger_entries_account_created_idx
  ON ledger_entries(account_id, created_at DESC, id DESC);

CREATE OR REPLACE FUNCTION ledger_validate_posted_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  target_id TEXT;
  tx_status TEXT;
  debit_total NUMERIC(36,18);
  credit_total NUMERIC(36,18);
  entry_count BIGINT;
  bad_asset_count BIGINT;
BEGIN
  IF TG_TABLE_NAME = 'ledger_transactions' THEN
    IF TG_OP = 'DELETE' THEN
      target_id := OLD.id;
    ELSE
      target_id := NEW.id;
    END IF;
  ELSE
    IF TG_OP = 'DELETE' THEN
      target_id := OLD.transaction_id;
    ELSE
      target_id := NEW.transaction_id;
    END IF;
  END IF;

  SELECT status INTO tx_status
  FROM ledger_transactions
  WHERE id = target_id;

  IF tx_status IS DISTINCT FROM 'posted' THEN
    RETURN NULL;
  END IF;

  SELECT
    COALESCE(SUM(amount) FILTER (WHERE entry_side = 'debit'), 0),
    COALESCE(SUM(amount) FILTER (WHERE entry_side = 'credit'), 0),
    COUNT(*),
    COUNT(*) FILTER (WHERE asset_code <> (
      SELECT asset_code FROM ledger_transactions WHERE id = target_id
    ))
  INTO debit_total, credit_total, entry_count, bad_asset_count
  FROM ledger_entries
  WHERE transaction_id = target_id;

  IF entry_count < 2 OR debit_total <> credit_total OR bad_asset_count <> 0 THEN
    RAISE EXCEPTION 'Ledger transaction % is not balanced', target_id
      USING ERRCODE = '23514';
  END IF;

  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION ledger_prevent_posted_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  current_status TEXT;
BEGIN
  IF TG_TABLE_NAME = 'ledger_transactions' THEN
    IF OLD.status = 'posted' THEN
      RAISE EXCEPTION 'Posted ledger transactions are immutable'
        USING ERRCODE = '55000';
    END IF;
    RETURN NEW;
  END IF;

  SELECT status INTO current_status
  FROM ledger_transactions
  WHERE id = COALESCE(NEW.transaction_id, OLD.transaction_id);

  IF current_status = 'posted' THEN
    RAISE EXCEPTION 'Entries of posted ledger transactions are immutable'
      USING ERRCODE = '55000';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS ledger_entries_immutable ON ledger_entries;
CREATE TRIGGER ledger_entries_immutable
  BEFORE UPDATE OR DELETE ON ledger_entries
  FOR EACH ROW EXECUTE FUNCTION ledger_prevent_posted_mutation();

DROP TRIGGER IF EXISTS ledger_entries_no_late_insert ON ledger_entries;
CREATE TRIGGER ledger_entries_no_late_insert
  BEFORE INSERT ON ledger_entries
  FOR EACH ROW EXECUTE FUNCTION ledger_prevent_posted_mutation();

DROP TRIGGER IF EXISTS ledger_transactions_immutable ON ledger_transactions;
CREATE TRIGGER ledger_transactions_immutable
  BEFORE UPDATE OR DELETE ON ledger_transactions
  FOR EACH ROW EXECUTE FUNCTION ledger_prevent_posted_mutation();

DROP TRIGGER IF EXISTS ledger_validate_on_post ON ledger_transactions;
CREATE CONSTRAINT TRIGGER ledger_validate_on_post
  AFTER INSERT OR UPDATE ON ledger_transactions
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION ledger_validate_posted_transaction();

DROP TRIGGER IF EXISTS ledger_validate_on_entry ON ledger_entries;
CREATE CONSTRAINT TRIGGER ledger_validate_on_entry
  AFTER INSERT OR UPDATE OR DELETE ON ledger_entries
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION ledger_validate_posted_transaction();

CREATE OR REPLACE VIEW ledger_account_balances AS
SELECT
  a.id AS account_id,
  a.owner_user_id,
  a.account_code,
  a.account_type,
  a.asset_code,
  a.status,
  COALESCE(SUM(
    CASE
      WHEN a.account_type IN ('user_available', 'user_held', 'platform_liability')
        THEN CASE WHEN e.entry_side = 'credit' THEN e.amount ELSE -e.amount END
      ELSE CASE WHEN e.entry_side = 'debit' THEN e.amount ELSE -e.amount END
    END
  ), 0)::NUMERIC(36,18) AS normal_balance,
  COUNT(e.id) AS entry_count
FROM ledger_accounts a
LEFT JOIN ledger_entries e ON e.account_id = a.id
LEFT JOIN ledger_transactions t
  ON t.id = e.transaction_id AND t.status = 'posted'
WHERE e.id IS NULL OR t.id IS NOT NULL
GROUP BY a.id, a.owner_user_id, a.account_code, a.account_type, a.asset_code, a.status;

COMMENT ON TABLE ledger_transactions IS
  'Immutable posted journal transactions. Every posted transaction must balance per asset.';
COMMENT ON TABLE ledger_entries IS
  'Append-only debit/credit entries; amounts are positive exact NUMERIC values.';
COMMENT ON VIEW ledger_account_balances IS
  'Normal balance: credit-normal liability accounts (including user wallets) are credits minus debits; other accounts are debits minus credits.';


-- Atomic posting API. The application sends one parameterized SELECT call;
-- PostgreSQL executes the whole journal post as one transaction.
CREATE OR REPLACE FUNCTION ledger_post_transaction(
  p_id TEXT,
  p_idempotency_key TEXT,
  p_transaction_type TEXT,
  p_asset_code TEXT,
  p_entries JSONB,
  p_reference_type TEXT DEFAULT NULL,
  p_reference_id TEXT DEFAULT NULL,
  p_description TEXT DEFAULT NULL,
  p_created_by TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS TABLE(transaction_id TEXT, was_created BOOLEAN)
LANGUAGE plpgsql
AS $$
DECLARE
  existing ledger_transactions%ROWTYPE;
  item RECORD;
  inserted_count BIGINT := 0;
BEGIN
  IF p_entries IS NULL OR jsonb_typeof(p_entries) <> 'array'
     OR jsonb_array_length(p_entries) < 2 THEN
    RAISE EXCEPTION 'At least two ledger entries are required'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO ledger_transactions (
    id, idempotency_key, transaction_type, status, asset_code,
    reference_type, reference_id, description, metadata, created_by
  ) VALUES (
    p_id, p_idempotency_key, p_transaction_type, 'draft', p_asset_code,
    p_reference_type, p_reference_id, p_description,
    COALESCE(p_metadata, '{}'::jsonb), p_created_by
  )
  ON CONFLICT (idempotency_key) DO NOTHING;

  IF NOT FOUND THEN
    SELECT * INTO existing
    FROM ledger_transactions
    WHERE idempotency_key = p_idempotency_key
    FOR UPDATE;

    IF existing.status <> 'posted'
       OR existing.transaction_type <> p_transaction_type
       OR existing.asset_code <> p_asset_code
       OR existing.reference_type IS DISTINCT FROM p_reference_type
       OR existing.reference_id IS DISTINCT FROM p_reference_id THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different or incomplete transaction'
        USING ERRCODE = '23505';
    END IF;

    RETURN QUERY SELECT existing.id, FALSE;
    RETURN;
  END IF;

  FOR item IN
    SELECT * FROM jsonb_to_recordset(p_entries)
      AS x(account_id TEXT, entry_side TEXT, amount NUMERIC)
  LOOP
    IF item.account_id IS NULL
       OR item.entry_side NOT IN ('debit', 'credit')
       OR item.amount IS NULL OR item.amount <= 0 THEN
      RAISE EXCEPTION 'Invalid ledger entry payload'
        USING ERRCODE = '22023';
    END IF;

    INSERT INTO ledger_entries (
      transaction_id, account_id, asset_code, entry_side, amount
    )
    SELECT p_id, a.id, p_asset_code, item.entry_side, item.amount
    FROM ledger_accounts a
    WHERE a.id = item.account_id
      AND a.asset_code = p_asset_code
      AND a.status = 'active';

    GET DIAGNOSTICS inserted_count = ROW_COUNT;
    IF inserted_count <> 1 THEN
      RAISE EXCEPTION 'Ledger account is missing, inactive, or has a different asset'
        USING ERRCODE = '23503';
    END IF;
  END LOOP;

  UPDATE ledger_transactions
  SET status = 'posted', posted_at = now()
  WHERE id = p_id;

  RETURN QUERY SELECT p_id, TRUE;
END;
$$;

COMMENT ON FUNCTION ledger_post_transaction IS
  'Posts an exact, balanced journal atomically; idempotency key prevents duplicate posting.';
