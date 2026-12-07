ALTER TABLE orders ADD COLUMN fulfillment_status TEXT NOT NULL DEFAULT 'awaiting_seller'
  CHECK (fulfillment_status IN ('awaiting_seller','preparing','shipped','delivered','collected'));
ALTER TABLE orders ADD COLUMN delivery_reference TEXT;
ALTER TABLE orders ADD COLUMN delivery_note TEXT;
ALTER TABLE orders ADD COLUMN delivered_at TEXT;
ALTER TABLE orders ADD COLUMN inspection_deadline TEXT;
ALTER TABLE orders ADD COLUMN transaction_model TEXT NOT NULL DEFAULT 'dias'
  CHECK (transaction_model IN ('dias','direct'));

CREATE TABLE IF NOT EXISTS order_disputes (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id TEXT NOT NULL REFERENCES users(id),
  seller_id TEXT NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  details TEXT NOT NULL,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','reviewing','resolved_buyer','resolved_seller')),
  admin_note TEXT,
  resolution_note TEXT,
  resolved_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_order_disputes_status ON order_disputes(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_inspection_deadline ON orders(inspection_deadline,fulfillment_status);
