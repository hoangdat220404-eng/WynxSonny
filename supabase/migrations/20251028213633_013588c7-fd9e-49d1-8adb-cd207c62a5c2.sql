-- Make user_id nullable to support system-wide vouchers
ALTER TABLE public.vouchers ALTER COLUMN user_id DROP NOT NULL;

-- Add discount_amount column for fixed dollar discounts
ALTER TABLE public.vouchers ADD COLUMN discount_amount numeric;

-- Add valid_from column for start date
ALTER TABLE public.vouchers ADD COLUMN valid_from timestamp with time zone;

-- Add usage_limit column (null means unlimited)
ALTER TABLE public.vouchers ADD COLUMN usage_limit integer;

-- Add used_count column to track usage
ALTER TABLE public.vouchers ADD COLUMN used_count integer NOT NULL DEFAULT 0;

-- Update RLS policy to allow anyone to view system-wide vouchers
DROP POLICY IF EXISTS "Users can view their own vouchers" ON public.vouchers;

CREATE POLICY "Users can view vouchers"
ON public.vouchers
FOR SELECT
USING (
  auth.uid() = user_id OR user_id IS NULL
);

-- Insert influencer vouchers for November 2025
INSERT INTO public.vouchers (code, discount_amount, discount_percentage, voucher_type, valid_from, expires_at, usage_limit, user_id)
VALUES 
  ('WYATT08', 8, 0, 'influencer', '2025-11-01 00:00:00+00', '2025-11-30 23:59:59+00', NULL, NULL),
  ('ARIANNA08', 8, 0, 'influencer', '2025-11-01 00:00:00+00', '2025-11-30 23:59:59+00', NULL, NULL),
  ('JASSY08', 8, 0, 'influencer', '2025-11-01 00:00:00+00', '2025-11-30 23:59:59+00', NULL, NULL),
  ('DIEGO08', 8, 0, 'influencer', '2025-11-01 00:00:00+00', '2025-11-30 23:59:59+00', NULL, NULL),
  ('FEHINTI08', 8, 0, 'influencer', '2025-11-01 00:00:00+00', '2025-11-30 23:59:59+00', NULL, NULL);