-- Happy Mall admin access control and audit foundation.
-- Admin identities are provisioned explicitly; no ordinary user is promoted automatically.

CREATE TABLE IF NOT EXISTS admin_roles (
  id TEXT PRIMARY KEY,
  role_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  permissions TEXT[] NOT NULL DEFAULT '{}',
  is_system BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_users (
  user_id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended')),
  note TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_user_roles (
  user_id TEXT NOT NULL REFERENCES admin_users(user_id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES admin_roles(id) ON DELETE RESTRICT,
  assigned_by TEXT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  before_data JSONB,
  after_data JSONB,
  reason TEXT,
  request_ip INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_users_status_idx
  ON admin_users(status);

CREATE INDEX IF NOT EXISTS admin_user_roles_role_idx
  ON admin_user_roles(role_id);

CREATE INDEX IF NOT EXISTS admin_audit_logs_actor_created_idx
  ON admin_audit_logs(actor_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS admin_audit_logs_resource_idx
  ON admin_audit_logs(resource_type, resource_id, created_at DESC);

INSERT INTO admin_roles (id, role_key, name, permissions)
VALUES
  ('role_super_admin', 'super_admin', '超级管理员', ARRAY['*']::TEXT[]),
  ('role_finance', 'finance', '财务管理员', ARRAY[
    'finance.read',
    'finance.deposit.read',
    'finance.withdrawal.read',
    'finance.withdrawal.review',
    'finance.reconciliation.read'
  ]::TEXT[]),
  ('role_customer_service', 'customer_service', '客服管理员', ARRAY[
    'users.read',
    'users.support',
    'finance.read',
    'finance.deposit.read',
    'finance.withdrawal.read'
  ]::TEXT[]),
  ('role_catalog_manager', 'catalog_manager', '商品管理员', ARRAY[
    'catalog.read',
    'catalog.write',
    'redemption.read'
  ]::TEXT[]),
  ('role_operations', 'operations', '运营管理员', ARRAY[
    'activities.read',
    'activities.write',
    'reports.read'
  ]::TEXT[])
ON CONFLICT (role_key) DO NOTHING;
