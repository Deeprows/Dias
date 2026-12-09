ALTER TABLE seller_verification_submissions ADD COLUMN city TEXT NOT NULL DEFAULT '';
ALTER TABLE seller_verification_submissions ADD COLUMN region TEXT NOT NULL DEFAULT '';
ALTER TABLE seller_verification_submissions ADD COLUMN postal_code TEXT NOT NULL DEFAULT '';
ALTER TABLE seller_verification_submissions ADD COLUMN location_lat REAL;
ALTER TABLE seller_verification_submissions ADD COLUMN location_lng REAL;
ALTER TABLE seller_verification_submissions ADD COLUMN location_accuracy_m REAL;
ALTER TABLE seller_verification_submissions ADD COLUMN location_captured_at TEXT;
ALTER TABLE seller_verification_submissions ADD COLUMN location_verification_status TEXT NOT NULL DEFAULT 'not_checked';
