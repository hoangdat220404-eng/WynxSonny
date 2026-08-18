-- Add per-account usage limit to vouchers table
ALTER TABLE public.vouchers 
ADD COLUMN uses_per_account integer DEFAULT 1;