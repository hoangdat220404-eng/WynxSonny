-- Update RLS policy for vouchers to allow viewing system-wide vouchers
DROP POLICY IF EXISTS "Users can view vouchers" ON public.vouchers;

CREATE POLICY "Users can view vouchers" 
ON public.vouchers 
FOR SELECT 
USING (auth.uid() = user_id OR user_id IS NULL);

-- Insert influencer voucher codes for November 2025
INSERT INTO public.vouchers (
  code,
  discount_amount,
  discount_percentage,
  voucher_type,
  valid_from,
  expires_at,
  usage_limit,
  user_id
) VALUES 
  ('WYATT08', 8, 0, 'influencer', '2025-11-01 00:00:00+00'::timestamp with time zone, '2025-11-30 23:59:59+00'::timestamp with time zone, NULL, NULL),
  ('ARIANNA08', 8, 0, 'influencer', '2025-11-01 00:00:00+00'::timestamp with time zone, '2025-11-30 23:59:59+00'::timestamp with time zone, NULL, NULL),
  ('JASSY08', 8, 0, 'influencer', '2025-11-01 00:00:00+00'::timestamp with time zone, '2025-11-30 23:59:59+00'::timestamp with time zone, NULL, NULL),
  ('DIEGO08', 8, 0, 'influencer', '2025-11-01 00:00:00+00'::timestamp with time zone, '2025-11-30 23:59:59+00'::timestamp with time zone, NULL, NULL),
  ('FEHINTI08', 8, 0, 'influencer', '2025-11-01 00:00:00+00'::timestamp with time zone, '2025-11-30 23:59:59+00'::timestamp with time zone, NULL, NULL)
ON CONFLICT (code) DO NOTHING;