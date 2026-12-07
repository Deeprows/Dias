CREATE TABLE IF NOT EXISTS order_payments (
  id TEXT PRIMARY KEY,
  buyer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reference TEXT NOT NULL UNIQUE,
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','processing','success','failed')),
  cart_snapshot_json TEXT NOT NULL,
  order_ids_json TEXT NOT NULL DEFAULT '[]',
  authorization_url TEXT,
  paystack_transaction_id TEXT,
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_order_payments_buyer ON order_payments(buyer_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_payments_status ON order_payments(status,created_at DESC);
