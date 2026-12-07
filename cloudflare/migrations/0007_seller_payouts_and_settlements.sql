-- Seller payout beneficiaries, order-level settlement ledger and controlled Paystack disbursements.
CREATE TABLE IF NOT EXISTS seller_payout_accounts (
  seller_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  recipient_code TEXT NOT NULL UNIQUE,
  bank_code TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_name TEXT NOT NULL,
  masked_account_number TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  verified_at TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS seller_payout_requests (
  id TEXT PRIMARY KEY,
  seller_id TEXT NOT NULL REFERENCES users(id),
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','processing','otp','success','failed','reversed','rejected')),
  reference TEXT NOT NULL UNIQUE,
  recipient_code TEXT NOT NULL,
  transfer_code TEXT,
  paystack_transfer_id TEXT,
  admin_note TEXT,
  failure_message TEXT,
  requested_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at TEXT,
  processed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_seller_payout_requests_seller ON seller_payout_requests(seller_id,requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_seller_payout_requests_status ON seller_payout_requests(status,requested_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_seller_one_open_payout ON seller_payout_requests(seller_id) WHERE status IN ('pending','processing','otp');

CREATE TABLE IF NOT EXISTS seller_settlements (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
  seller_id TEXT NOT NULL REFERENCES users(id),
  buyer_id TEXT NOT NULL REFERENCES users(id),
  gross_amount_minor INTEGER NOT NULL CHECK (gross_amount_minor > 0),
  platform_fee_minor INTEGER NOT NULL DEFAULT 0 CHECK (platform_fee_minor >= 0),
  net_amount_minor INTEGER NOT NULL CHECK (net_amount_minor > 0),
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'available'
    CHECK (status IN ('available','payout_pending','paid')),
  payout_request_id TEXT REFERENCES seller_payout_requests(id),
  available_at TEXT NOT NULL,
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_seller_settlements_seller ON seller_settlements(seller_id,status,available_at);
CREATE INDEX IF NOT EXISTS idx_seller_settlements_payout ON seller_settlements(payout_request_id);
