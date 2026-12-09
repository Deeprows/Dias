-- Record whether the uploaded ID number matched locally or needs manual review.
ALTER TABLE seller_verification_submissions
ADD COLUMN id_number_match_status TEXT NOT NULL DEFAULT 'manual_review';
