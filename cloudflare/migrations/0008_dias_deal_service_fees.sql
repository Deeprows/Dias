-- Buyer-facing Dias Deal service fee. Direct Deals remain outside platform checkout.
ALTER TABLE order_payments
  ADD COLUMN service_fee_minor INTEGER NOT NULL DEFAULT 0 CHECK (service_fee_minor >= 0);


ALTER TABLE orders
  ADD COLUMN buyer_service_fee_minor INTEGER NOT NULL DEFAULT 0 CHECK (buyer_service_fee_minor >= 0);
